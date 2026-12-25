// src/components/examinations/ExamResultsEntryGrid.jsx
import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { supabase } from '../../utils/supabase';
import { showToast } from '../../utils/toast';

/**
 * Multi-Subject Mark Entry Grid
 * Displays all selected subjects in a single comprehensive table view.
 *
 * Capabilities:
 * - Columns for all selected subjects side-by-side
 * - Per-subject column editing permission (subject teacher, invigilator, coordinator)
 * - Read-only display with lock indicator for unauthorized subjects
 * - Keyboard navigation (Enter / ArrowDown to next student, ArrowRight / Tab to next subject)
 * - Quick batch actions: Fill Remaining, Mark Remaining Absent
 * - Live calculations: Student Total, %, Pass/Fail status
 * - Instant debounced saving to Supabase with real-time feedback
 */
const ExamResultsEntryGrid = ({
  results = [], // Array of result objects
  subjects = [], // Array of subject objects
  students = [],
  onStatusUpdate,
  canEditMap = {}, // Object mapping resultId -> boolean
  invigilatorNames = {}, // Object mapping resultId -> invigilator name
  canOverrideInvigilator = false,
  isCoordinator = false,
  userRoles = [],
  searchQuery: propSearchQuery,
  onReload,
  // Save Mode & Quick Fill props (controlled by parent ExamResultsManager)
  saveMode = 'auto',
  setSaveMode = () => {},
  pendingChanges = {},
  setPendingChanges = () => {},
  hasUnsavedChanges = false,
  setHasUnsavedChanges = () => {},
  showQuickFillModal = false,
  setShowQuickFillModal = () => {},
  quickFillSubjectId = '',
  setQuickFillSubjectId = () => {},
  quickFillValue = '',
  setQuickFillValue = () => {},
  saveAllPendingChanges = () => {},
  handleQuickFill = () => {},
  onRemoveSubject = null,
  canRemoveSubject = false,
  isLocked = false,
}) => {
  // allEntries structure: { [resultId]: { [studentId]: entryObject } }
  const [allEntries, setAllEntries] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingCells, setSavingCells] = useState(new Set()); // Set of "resultId_studentId"
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const activeSearchQuery = propSearchQuery !== undefined ? propSearchQuery : internalSearchQuery;

  const debounceTimers = useRef({});
  const inputRefs = useRef({}); // "rowIdx_colIdx" -> input DOM element
  const acknowledgedZeroCellsRef = useRef(new Set());
  const [zeroConfirmModal, setZeroConfirmModal] = useState(null);
  // Store the latest values to avoid stale closures in debounced saves
  const latestEntriesRef = useRef(allEntries);
  latestEntriesRef.current = allEntries;

  useEffect(() => {
    if (!showQuickFillModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        setShowQuickFillModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showQuickFillModal, setShowQuickFillModal]);

  useEffect(() => {
    if (!zeroConfirmModal) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        const key = `${zeroConfirmModal.resultId}_${zeroConfirmModal.studentId}`;
        acknowledgedZeroCellsRef.current.add(key);
        setZeroConfirmModal(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [zeroConfirmModal]);

  // Load entries for all selected results from DB
  const loadAllEntries = useCallback(async () => {
    if (!results || results.length === 0) {
      setAllEntries({});
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const resultIds = results.map((r) => r.id);
      const { data, error } = await supabase
        .from('exam_result_entries')
        .select('*')
        .in('result_id', resultIds);

      if (error) throw error;

      const entriesMap = {};
      results.forEach((r) => {
        entriesMap[String(r.id)] = {};
      });

      (data || []).forEach((entry) => {
        const rId = String(entry.result_id);
        if (entriesMap[rId]) {
          // Store by both student_id and admission_no so all lookups succeed regardless of key used
          if (entry.student_id) {
            entriesMap[rId][String(entry.student_id)] = entry;
          }
          if (entry.admission_no) {
            entriesMap[rId][String(entry.admission_no)] = entry;
          }
        }
      });

      setAllEntries(entriesMap);
    } catch (err) {
      console.error('Failed to load exam entries:', err);
      showToast('Failed to load marks entries', 'error');
    } finally {
      setLoading(false);
    }
  }, [results]);

  useEffect(() => {
    loadAllEntries();
  }, [loadAllEntries]);

  // Listen for save-all event from parent
  useEffect(() => {
    const handleSaveAll = (event) => {
      const { changesToSave } = event.detail;
      // Process the save all logic here
      const promises = [];
      Object.entries(changesToSave).forEach(([resultId, studentChanges]) => {
        Object.entries(studentChanges).forEach(([studentId, patch]) => {
          const studentObj = students.find((s) => String(s.id) === String(studentId));
          const admissionNo = studentObj?.admission_no || null;
          const stuKey = admissionNo ? String(admissionNo) : String(studentId);

          const currentResultEntries = latestEntriesRef.current[String(resultId)] || {};
          const existing = currentResultEntries[String(studentId)] || currentResultEntries[stuKey];

          const marksVal =
            patch.marks_obtained !== undefined ? patch.marks_obtained : existing?.marks_obtained;
          const isAbsentVal =
            patch.is_absent !== undefined ? patch.is_absent : existing?.is_absent || false;
          const remarksVal =
            patch.remarks !== undefined ? patch.remarks : existing?.remarks || null;

          const payload = {
            result_id: Number(resultId),
            student_id: Number(studentId),
            admission_no: admissionNo,
            marks_obtained:
              isAbsentVal || marksVal === '' || marksVal === null || marksVal === undefined
                ? null
                : Number(marksVal),
            is_absent: Boolean(isAbsentVal),
            remarks: remarksVal,
          };

          if (existing?.id) {
            promises.push(
              supabase.from('exam_result_entries').update(payload).eq('id', existing.id)
            );
          } else {
            promises.push(
              supabase
                .from('exam_result_entries')
                .upsert(payload, { onConflict: 'result_id,student_id' })
            );
          }
        });
      });

      Promise.all(promises)
        .then(() => {
          showToast('All changes saved successfully', 'success');
          setPendingChanges({});
          setHasUnsavedChanges(false);
          loadAllEntries();
        })
        .catch((err) => {
          console.error('Save all error:', err);
          showToast('Save failed: ' + err.message, 'error');
        })
        .finally(() => {
          setSavingCells((prev) => {
            const next = new Set(prev);
            Object.entries(changesToSave).forEach(([resultId, studentChanges]) => {
              Object.keys(studentChanges).forEach((studentId) => {
                next.delete(`${resultId}_${studentId}`);
              });
            });
            return next;
          });
        });
    };

    window.addEventListener('exam-results-save-all', handleSaveAll);
    return () => window.removeEventListener('exam-results-save-all', handleSaveAll);
  }, [loadAllEntries, setPendingChanges, setHasUnsavedChanges, students]);

  // Listen for quick-fill event from parent
  useEffect(() => {
    const handleQuickFill = async (event) => {
      const { subjectId, value, targetResult } = event.detail;
      if (!subjectId || value === '') return;
      if (!targetResult || !(canEditMap[targetResult.id] ?? canEditMap[String(targetResult.id)])) {
        showToast('You do not have permission to edit marks for this subject', 'error');
        return;
      }

      const currentResEntries = allEntries[String(targetResult.id)] || {};
      const unfilledStudents = students.filter((stu) => {
        const stuKey = String(stu.admission_no || stu.id);
        const e = currentResEntries[String(stu.id)] || currentResEntries[stuKey];
        return !e || (!e.is_absent && (e.marks_obtained === '' || e.marks_obtained === null));
      });

      if (unfilledStudents.length === 0) {
        showToast('No unfilled students remaining for this subject', 'info');
        setShowQuickFillModal(false);
        return;
      }

      try {
        const promises = unfilledStudents.map((stu) => {
          const stuKey = String(stu.admission_no || stu.id);
          const existing = currentResEntries[String(stu.id)] || currentResEntries[stuKey];
          const payload = {
            result_id: targetResult.id,
            student_id: stu.id,
            admission_no: stu.admission_no || null,
            marks_obtained: Number(value),
            is_absent: false,
          };
          if (existing?.id) {
            return supabase.from('exam_result_entries').update(payload).eq('id', existing.id);
          } else {
            return supabase
              .from('exam_result_entries')
              .upsert(payload, { onConflict: 'result_id,student_id' });
          }
        });

        await Promise.all(promises);
        showToast(`Filled marks for ${unfilledStudents.length} students`, 'success');
        setShowQuickFillModal(false);
        setQuickFillValue('');
        loadAllEntries();
      } catch (err) {
        showToast('Quick fill error: ' + err.message, 'error');
      }
    };

    window.addEventListener('exam-results-quick-fill', handleQuickFill);
    return () => window.removeEventListener('exam-results-quick-fill', handleQuickFill);
  }, [allEntries, students, canEditMap, loadAllEntries, setShowQuickFillModal, setQuickFillValue]);

  // Save a single entry to DB - uses latestEntriesRef to avoid stale closure and re-renders
  const saveCellEntry = useCallback(
    async (resultId, studentId, patch) => {
      const cellKey = `${resultId}_${studentId}`;
      setSavingCells((prev) => new Set(prev).add(cellKey));

      try {
        const studentObj = students.find((s) => String(s.id) === String(studentId));
        const admissionNo = studentObj?.admission_no || null;
        const stuKey = admissionNo ? String(admissionNo) : String(studentId);

        const currentResultEntries = latestEntriesRef.current[String(resultId)] || {};
        const existing = currentResultEntries[String(studentId)] || currentResultEntries[stuKey];

        const marksVal =
          patch.marks_obtained !== undefined ? patch.marks_obtained : existing?.marks_obtained;
        const isAbsentVal =
          patch.is_absent !== undefined ? patch.is_absent : existing?.is_absent || false;
        const remarksVal = patch.remarks !== undefined ? patch.remarks : existing?.remarks || null;

        const payload = {
          result_id: Number(resultId),
          student_id: Number(studentId),
          admission_no: admissionNo,
          marks_obtained:
            isAbsentVal || marksVal === '' || marksVal === null || marksVal === undefined
              ? null
              : Number(marksVal),
          is_absent: Boolean(isAbsentVal),
          remarks: remarksVal,
        };

        let savedId = existing?.id;

        if (existing?.id) {
          const { error } = await supabase
            .from('exam_result_entries')
            .update(payload)
            .eq('id', existing.id);
          if (error) throw error;
        } else {
          const { data, error } = await supabase
            .from('exam_result_entries')
            .upsert(payload, { onConflict: 'result_id,student_id' })
            .select()
            .single();
          if (error) throw error;
          if (data?.id) savedId = data.id;
        }

        // Update local state by both studentId and admissionNo
        setAllEntries((prev) => {
          const next = { ...prev };
          const resMap = next[String(resultId)] ? { ...next[String(resultId)] } : {};
          const fullEntry = { ...(existing || {}), ...payload, id: savedId };
          resMap[String(studentId)] = fullEntry;
          if (admissionNo) {
            resMap[String(admissionNo)] = fullEntry;
          }
          next[String(resultId)] = resMap;
          return next;
        });

        // Check if all students for this result are filled
        const updatedEntries = {
          ...currentResultEntries,
          [String(studentId)]: { ...(existing || {}), ...payload, id: savedId },
          ...(admissionNo
            ? { [String(admissionNo)]: { ...(existing || {}), ...payload, id: savedId } }
            : {}),
        };
        const allFilled = students.every((s) => {
          const key1 = String(s.id);
          const key2 = s.admission_no ? String(s.admission_no) : key1;
          const e = updatedEntries[key1] || updatedEntries[key2];
          return e && (e.is_absent || (e.marks_obtained !== null && e.marks_obtained !== ''));
        });

        if (allFilled && onStatusUpdate) {
          onStatusUpdate(Number(resultId), 'completed');
        } else if (
          students.some((s) => {
            const key1 = String(s.id);
            const key2 = s.admission_no ? String(s.admission_no) : key1;
            const e = updatedEntries[key1] || updatedEntries[key2];
            return e && (e.is_absent || e.marks_obtained !== null);
          }) &&
          onStatusUpdate
        ) {
          onStatusUpdate(Number(resultId), 'in_progress');
        }
      } catch (err) {
        console.error('Save cell error:', err);
        showToast('Save failed: ' + err.message, 'error');
      } finally {
        setSavingCells((prev) => {
          const next = new Set(prev);
          next.delete(cellKey);
          return next;
        });
      }
    },
    [students, onStatusUpdate]
  );

  // Handle local marks edit with debouncing
  const handleMarksChange = (resultId, studentId, value) => {
    const cellKey = `${resultId}_${studentId}`;
    const trimmed = String(value ?? '').trim();
    const isZeroVal = trimmed !== '' && !isNaN(Number(trimmed)) && Number(trimmed) === 0;
    if (!isZeroVal) {
      acknowledgedZeroCellsRef.current.delete(cellKey);
    }

    const studentObj = students.find((s) => String(s.id) === String(studentId));
    const admissionNo = studentObj?.admission_no || null;
    const stuKey = admissionNo ? String(admissionNo) : String(studentId);

    // Update local state immediately for responsive typing
    setAllEntries((prev) => {
      const next = { ...prev };
      const currentRes = next[String(resultId)] ? { ...next[String(resultId)] } : {};
      const existing = currentRes[String(studentId)] ||
        currentRes[stuKey] || {
          student_id: studentId,
          result_id: resultId,
        };
      const updatedEntry = { ...existing, marks_obtained: value, is_absent: false };
      currentRes[String(studentId)] = updatedEntry;
      if (admissionNo) {
        currentRes[String(admissionNo)] = updatedEntry;
      }
      next[String(resultId)] = currentRes;
      return next;
    });

    if (saveMode === 'auto') {
      const timerKey = `${resultId}_${studentId}`;
      clearTimeout(debounceTimers.current[timerKey]);
      // Hold auto-save when 0 is typed until user confirms absent vs present in onBlur modal
      if (isZeroVal && !acknowledgedZeroCellsRef.current.has(cellKey)) {
        return;
      }
      debounceTimers.current[timerKey] = setTimeout(() => {
        saveCellEntry(resultId, studentId, { marks_obtained: value, is_absent: false });
      }, 500);
    } else {
      // Manual save mode - track pending changes
      setPendingChanges((prev) => {
        const next = { ...prev };
        if (!next[String(resultId)]) next[String(resultId)] = {};
        next[String(resultId)][String(studentId)] = {
          marks_obtained: value,
          is_absent: false,
          remarks: null,
        };
        return next;
      });
      setHasUnsavedChanges(true);
    }
  };

  // Prompt confirmation when user finishes entering 0 marks
  const handleMarksBlur = (resultId, studentId, value, resultObj, studentObj) => {
    const cellKey = `${resultId}_${studentId}`;
    const trimmed = String(value ?? '').trim();
    const isZeroVal = trimmed !== '' && !isNaN(Number(trimmed)) && Number(trimmed) === 0;
    if (!isZeroVal) return;

    const currentRes = latestEntriesRef.current[String(resultId)] || {};
    const stuKey = studentObj?.admission_no ? String(studentObj.admission_no) : String(studentId);
    const entry = currentRes[String(studentId)] || currentRes[stuKey];
    if (entry?.is_absent) return;
    if (acknowledgedZeroCellsRef.current.has(cellKey)) return;

    const subjectObj = subjects.find((s) => String(s.id) === String(resultObj?.subject_id));
    setZeroConfirmModal({
      resultId,
      studentId,
      studentName: studentObj?.name || studentObj?.full_name || `Student #${studentId}`,
      subjectName: subjectObj?.name || `Subject #${resultObj?.subject_id}`,
    });
  };

  const handleConfirmZeroAsAbsent = () => {
    if (!zeroConfirmModal) return;
    const { resultId, studentId } = zeroConfirmModal;
    const cellKey = `${resultId}_${studentId}`;
    clearTimeout(debounceTimers.current[cellKey]);
    acknowledgedZeroCellsRef.current.delete(cellKey);
    setZeroConfirmModal(null);

    const studentObj = students.find((s) => String(s.id) === String(studentId));
    const admissionNo = studentObj?.admission_no || null;
    const stuKey = admissionNo ? String(admissionNo) : String(studentId);

    setAllEntries((prev) => {
      const next = { ...prev };
      const resMap = next[String(resultId)] ? { ...next[String(resultId)] } : {};
      const existing = resMap[String(studentId)] ||
        resMap[stuKey] || {
          student_id: studentId,
          result_id: resultId,
        };
      const updatedEntry = {
        ...existing,
        is_absent: true,
        marks_obtained: '',
      };
      resMap[String(studentId)] = updatedEntry;
      if (admissionNo) {
        resMap[String(admissionNo)] = updatedEntry;
      }
      next[String(resultId)] = resMap;
      return next;
    });

    if (saveMode === 'auto') {
      saveCellEntry(resultId, studentId, { is_absent: true, marks_obtained: null });
    } else {
      setPendingChanges((prev) => {
        const next = { ...prev };
        if (!next[String(resultId)]) next[String(resultId)] = {};
        next[String(resultId)][String(studentId)] = {
          marks_obtained: null,
          is_absent: true,
          remarks: 'Absent',
        };
        return next;
      });
      setHasUnsavedChanges(true);
    }
    showToast(`Marked ${zeroConfirmModal.studentName} as Absent`, 'info');
  };

  const handleKeepZeroPresent = () => {
    if (!zeroConfirmModal) return;
    const { resultId, studentId } = zeroConfirmModal;
    const cellKey = `${resultId}_${studentId}`;
    acknowledgedZeroCellsRef.current.add(cellKey);
    setZeroConfirmModal(null);
    if (saveMode === 'auto') {
      saveCellEntry(resultId, studentId, { marks_obtained: 0, is_absent: false });
    }
  };

  // Toggle absent state
  const handleAbsentToggle = (resultId, studentId) => {
    const studentObj = students.find((s) => String(s.id) === String(studentId));
    const admissionNo = studentObj?.admission_no || null;
    const stuKey = admissionNo ? String(admissionNo) : String(studentId);

    const currentRes = allEntries[String(resultId)] || {};
    const current = currentRes[String(studentId)] || currentRes[stuKey];
    const newAbsent = !current?.is_absent;

    setAllEntries((prev) => {
      const next = { ...prev };
      const resMap = next[String(resultId)] ? { ...next[String(resultId)] } : {};
      const existing = resMap[String(studentId)] ||
        resMap[stuKey] || {
          student_id: studentId,
          result_id: resultId,
        };
      const updatedEntry = {
        ...existing,
        is_absent: newAbsent,
        marks_obtained: newAbsent ? '' : existing.marks_obtained,
      };
      resMap[String(studentId)] = updatedEntry;
      if (admissionNo) {
        resMap[String(admissionNo)] = updatedEntry;
      }
      next[String(resultId)] = resMap;
      return next;
    });

    if (saveMode === 'auto') {
      saveCellEntry(resultId, studentId, {
        is_absent: newAbsent,
        marks_obtained: newAbsent ? null : current?.marks_obtained,
      });
    } else {
      // Manual save mode - track pending changes
      setPendingChanges((prev) => {
        const next = { ...prev };
        if (!next[String(resultId)]) next[String(resultId)] = {};
        next[String(resultId)][String(studentId)] = {
          marks_obtained: newAbsent ? null : current?.marks_obtained,
          is_absent: newAbsent,
          remarks: newAbsent ? 'Absent' : null,
        };
        return next;
      });
      setHasUnsavedChanges(true);
    }
  };

  // Keyboard navigation across cells
  const handleKeyDown = (e, rowIdx, colIdx, resultId, studentId) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      const nextInput = inputRefs.current[`${rowIdx + 1}_${colIdx}`];
      if (nextInput) nextInput.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevInput = inputRefs.current[`${rowIdx - 1}_${colIdx}`];
      if (prevInput) prevInput.focus();
    } else if (e.key === 'ArrowRight' && e.target.selectionStart === e.target.value.length) {
      const nextColInput = inputRefs.current[`${rowIdx}_${colIdx + 1}`];
      if (nextColInput) {
        e.preventDefault();
        nextColInput.focus();
      }
    } else if (e.key === 'ArrowLeft' && e.target.selectionStart === 0) {
      const prevColInput = inputRefs.current[`${rowIdx}_${colIdx - 1}`];
      if (prevColInput) {
        e.preventDefault();
        prevColInput.focus();
      }
    } else if (e.key === 'a' || e.key === 'A') {
      // Shortcut to toggle absent
      e.preventDefault();
      handleAbsentToggle(resultId, studentId);
      // Advance to next row
      const nextInput = inputRefs.current[`${rowIdx + 1}_${colIdx}`];
      if (nextInput) nextInput.focus();
    }
  };

  // Mark all remaining unfilled students as absent for editable subjects
  const handleMarkRemainingAbsent = async (targetResultId) => {
    const targetResult = results.find((r) => String(r.id) === String(targetResultId));
    if (!targetResult || !(canEditMap[targetResult.id] ?? canEditMap[String(targetResult.id)]))
      return;

    const currentResEntries = allEntries[String(targetResult.id)] || {};
    const unfilled = students.filter((stu) => {
      const stuKey = String(stu.admission_no || stu.id);
      const e = currentResEntries[String(stu.id)] || currentResEntries[stuKey];
      return !e || (!e.is_absent && (e.marks_obtained === '' || e.marks_obtained === null));
    });

    if (unfilled.length === 0) {
      showToast('No unentered students remaining', 'info');
      return;
    }

    try {
      const promises = unfilled.map((stu) => {
        const stuKey = String(stu.admission_no || stu.id);
        const existing = currentResEntries[String(stu.id)] || currentResEntries[stuKey];
        const payload = {
          result_id: targetResult.id,
          student_id: stu.id,
          admission_no: stu.admission_no || null,
          marks_obtained: null,
          is_absent: true,
          remarks: 'Absent',
        };
        if (existing?.id) {
          return supabase.from('exam_result_entries').update(payload).eq('id', existing.id);
        } else {
          return supabase
            .from('exam_result_entries')
            .upsert(payload, { onConflict: 'result_id,student_id' });
        }
      });
      await Promise.all(promises);
      showToast(`Marked ${unfilled.length} students as absent`, 'success');
      loadAllEntries();
      if (onStatusUpdate) onStatusUpdate(targetResult.id, 'completed');
    } catch (err) {
      showToast('Error marking absent: ' + err.message, 'error');
    }
  };

  // Calculate completion status for each subject column
  const columnStats = useMemo(() => {
    const stats = {};
    results.forEach((result) => {
      const resEntries = allEntries[String(result.id)] || {};
      let total = 0;
      let filled = 0;
      students.forEach((stu) => {
        total++;
        const e = resEntries[String(stu.admission_no || stu.id)];
        if (e) {
          if (e.is_absent || (e.marks_obtained !== '' && e.marks_obtained !== null)) {
            filled++;
          }
        }
      });
      stats[result.id] = { total, filled, pct: total > 0 ? Math.round((filled / total) * 100) : 0 };
    });
    return stats;
  }, [results, students, allEntries]);

  // Filter students based on search query
  const filteredStudents = useMemo(() => {
    if (!activeSearchQuery.trim()) return students;
    const q = activeSearchQuery.toLowerCase().trim();
    return students.filter(
      (s) =>
        (s.student_name || '').toLowerCase().includes(q) ||
        (s.admission_no || '').toLowerCase().includes(q) ||
        String(s.roll_no || '')
          .toLowerCase()
          .includes(q)
    );
  }, [students, activeSearchQuery]);

  // Overall statistics across all selected results
  const overallStats = useMemo(() => {
    let totalPossible = 0;
    let totalFilled = 0;
    let totalAbsent = 0;

    results.forEach((r) => {
      const resEntries = allEntries[String(r.id)] || {};
      students.forEach((stu) => {
        totalPossible++;
        const e = resEntries[String(stu.admission_no || stu.id)];
        if (e) {
          if (e.is_absent) {
            totalFilled++;
            totalAbsent++;
          } else if (e.marks_obtained !== '' && e.marks_obtained !== null) {
            totalFilled++;
          }
        }
      });
    });

    const pct = totalPossible > 0 ? Math.round((totalFilled / totalPossible) * 100) : 0;
    return { totalPossible, totalFilled, totalAbsent, pct };
  }, [results, students, allEntries]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Published Exam Lock Banner */}
      {isLocked && (
        <div className="flex items-center gap-2.5 p-3.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl text-xs font-bold shadow-2xs">
          <i className="fas fa-lock text-amber-600 text-sm shrink-0" />
          <span>
            Progress Report is published for this examination. Marks editing is locked for teachers.
          </span>
        </div>
      )}

      {/* Controls & Progress Bar */}

      {/* Multi-Subject Table */}
      <div className="bg-white border border-light-border rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto relative max-h-[700px] overflow-y-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-slate-50 z-20 shadow-2xs">
              <tr className="border-b border-light-border text-dark-slate font-bold">
                {/* Fixed Columns: Index & Student */}
                <th className="py-3 px-3 text-left w-8 sticky left-0 bg-slate-50 z-30">#</th>
                <th className="py-3 px-4 text-left sticky left-8 bg-slate-50 z-30 border-r border-light-border shadow-xs min-w-[160px] sm:min-w-[200px]">
                  Student Details
                </th>

                {/* Dynamic Subject Columns */}
                {results.map((result, colIdx) => {
                  const subject = subjects[colIdx];
                  const canEdit = Boolean(canEditMap[result.id] ?? canEditMap[String(result.id)]);
                  const invigName =
                    invigilatorNames[result.id] || invigilatorNames[String(result.id)];
                  const stats = columnStats[result.id] || { total: 0, filled: 0, pct: 0 };

                  // Determine border color based on completion status
                  const getHeaderBorderColor = () => {
                    if (stats.pct === 100) return 'border-emerald-500'; // Complete - green
                    if (stats.pct > 0) return 'border-amber-500'; // In progress - yellow
                    return 'border-slate-400'; // Pending - darker grey for visibility
                  };

                  const getHeaderBgColor = () => {
                    if (stats.pct === 100) return 'bg-emerald-50';
                    if (stats.pct > 0) return 'bg-amber-50';
                    return 'bg-slate-50';
                  };

                  return (
                    <th
                      key={result.id}
                      className={`relative py-3 px-3 text-center border-r border-slate-200 min-w-[160px] max-w-[220px] border-t-8 ${getHeaderBorderColor()} ${getHeaderBgColor()}`}
                      style={{ borderTopWidth: '8px' }}
                    >
                      {/* Progress bar at top of header */}
                      <div
                        className="absolute top-0 left-0 right-0 h-1.5 rounded-t-lg"
                        style={{
                          backgroundColor:
                            stats.pct === 100 ? '#10b981' : stats.pct > 0 ? '#f59e0b' : '#94a3b8',
                          width: `${stats.pct}%`,
                        }}
                      />
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        <span className="font-black text-dark-primary text-xs">
                          {subject?.name || `Sub #${result.subject_id}`}
                        </span>
                        {!result.is_from_schedule && (
                          <span
                            className="text-[8px] font-extrabold uppercase px-1 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200"
                            title="Ad-Hoc Subject"
                          >
                            Ad-Hoc
                          </span>
                        )}
                        {!canEdit && (
                          <span title="Read-only: You do not have permission to edit marks for this subject">
                            <i className="fas fa-lock text-slate-400 text-[10px]" />
                          </span>
                        )}
                        {onRemoveSubject && canRemoveSubject && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveSubject(result.subject_id);
                            }}
                            className="w-4 h-4 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-100/70 flex items-center justify-center transition-all cursor-pointer ml-0.5"
                            title={`Remove ${subject?.name || 'subject'} from Mark Entry (${!result.is_from_schedule ? 'Ad-Hoc' : 'Scheduled'})`}
                          >
                            <i className="fas fa-trash-alt text-[9px]" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-center gap-1 text-[10px] text-dark-muted font-normal mt-0.5">
                        <span>
                          Max: <strong>{result.max_marks}</strong>
                        </span>
                        {result.pass_marks && (
                          <span>
                            · Pass: <strong>{result.pass_marks}</strong>
                          </span>
                        )}
                      </div>
                      {invigName && (
                        <div className="text-[9px] text-emerald-700 font-semibold truncate mt-0.5">
                          Invig: {invigName}
                        </div>
                      )}
                      {/* Progress indicator */}
                      <div className="mt-1 flex items-center justify-center gap-1 text-[9px]">
                        <span
                          className={`font-semibold ${
                            stats.pct === 100
                              ? 'text-emerald-700'
                              : stats.pct > 0
                                ? 'text-amber-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {stats.filled}/{stats.total} ({stats.pct}%)
                        </span>
                      </div>
                      {canEdit && !isLocked && (
                        <div className="mt-1 flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMarkRemainingAbsent(result.id)}
                            className="text-[9px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-1.5 py-0.5 rounded cursor-pointer"
                            title="Mark remaining empty students as absent"
                          >
                            Mark Rest Absent
                          </button>
                        </div>
                      )}
                    </th>
                  );
                })}

                {/* Summary Columns */}
                <th className="py-3 px-3 text-center w-24 bg-slate-100/70 border-r border-slate-200">
                  Total
                </th>
                <th className="py-3 px-3 text-center w-20 bg-slate-100/70 border-r border-slate-200">
                  %
                </th>
                <th className="py-3 px-3 text-center w-20 bg-slate-100/70">Result</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-light-border">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={results.length + 5}
                    className="text-center py-12 text-xs text-dark-muted font-semibold"
                  >
                    No students found matching the criteria.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu, rowIdx) => {
                  let studentObtainedTotal = 0;
                  let studentMaxTotal = 0;
                  let hasAnyFail = false;
                  let allSubjectsEntered = true;

                  return (
                    <tr key={stu.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Row number */}
                      <td className="py-2.5 px-3 text-dark-muted text-[11px] font-mono font-bold sticky left-0 bg-white z-10">
                        {rowIdx + 1}
                      </td>

                      {/* Student info */}
                      <td className="py-2.5 px-4 sticky left-8 bg-white z-10 border-r border-light-border shadow-xs">
                        <div className="font-bold text-dark-primary text-xs truncate max-w-[150px] sm:max-w-[190px]">
                          {stu.student_name}
                        </div>
                        <div className="text-[10px] text-dark-muted font-mono truncate">
                          Adm: {stu.admission_no}
                        </div>
                      </td>

                      {/* Subject Mark Columns */}
                      {results.map((result, colIdx) => {
                        const canEdit =
                          !isLocked &&
                          Boolean(canEditMap[result.id] ?? canEditMap[String(result.id)]);
                        const stuKey = String(stu.admission_no || stu.id);
                        const cellKey = `${result.id}_${stuKey}`;
                        const entry = allEntries[String(result.id)]?.[stuKey];
                        const isSaving = savingCells.has(cellKey);

                        const marks = entry?.marks_obtained;
                        const isAbsent = Boolean(entry?.is_absent);
                        const numMarks =
                          marks !== '' && marks !== null && marks !== undefined
                            ? Number(marks)
                            : null;

                        const isOver =
                          !isAbsent && numMarks !== null && numMarks > Number(result.max_marks);
                        const isPassing =
                          result.pass_marks &&
                          !isAbsent &&
                          numMarks !== null &&
                          numMarks >= Number(result.pass_marks);
                        const isFailing =
                          result.pass_marks &&
                          !isAbsent &&
                          numMarks !== null &&
                          numMarks < Number(result.pass_marks);

                        // Accumulate summary totals
                        if (isAbsent) {
                          studentMaxTotal += Number(result.max_marks);
                          hasAnyFail = true;
                        } else if (numMarks !== null) {
                          studentObtainedTotal += numMarks;
                          studentMaxTotal += Number(result.max_marks);
                          if (isFailing) hasAnyFail = true;
                        } else {
                          allSubjectsEntered = false;
                          studentMaxTotal += Number(result.max_marks);
                        }

                        return (
                          <td
                            key={result.id}
                            className={`py-2 px-2 text-center border-r border-slate-100 ${
                              isAbsent
                                ? 'bg-red-50/40'
                                : isOver
                                  ? 'bg-amber-50/40'
                                  : isFailing
                                    ? 'bg-rose-50/20'
                                    : ''
                            }`}
                          >
                            {canEdit ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <div className="relative inline-flex items-center justify-center">
                                  <input
                                    ref={(el) => {
                                      inputRefs.current[`${rowIdx}_${colIdx}`] = el;
                                    }}
                                    type="number"
                                    inputMode="decimal"
                                    min="0"
                                    max={result.max_marks}
                                    step="1"
                                    disabled={isAbsent}
                                    placeholder="—"
                                    value={isAbsent ? '' : (marks ?? '')}
                                    onFocus={(e) => e.target.select()}
                                    onKeyDown={(e) =>
                                      handleKeyDown(e, rowIdx, colIdx, result.id, stu.id)
                                    }
                                    onChange={(e) =>
                                      handleMarksChange(result.id, stu.id, e.target.value)
                                    }
                                    onBlur={(e) =>
                                      handleMarksBlur(result.id, stu.id, e.target.value, result, stu)
                                    }
                                    className={`w-16 text-center font-bold px-1.5 py-1 text-xs border rounded-xl outline-none focus:ring-2 focus:ring-emerald-400 transition-all ${
                                      isAbsent
                                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                        : isOver
                                          ? 'border-orange-400 bg-orange-50 text-orange-800'
                                          : isPassing
                                            ? 'border-emerald-300 bg-emerald-50/40 text-emerald-900'
                                            : isFailing
                                              ? 'border-rose-300 bg-rose-50/40 text-rose-900'
                                              : 'border-light-border bg-white text-dark-primary'
                                    }`}
                                  />
                                  {isSaving && (
                                    <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                  )}
                                </div>

                                {/* Absent toggle button */}
                                <button
                                  type="button"
                                  onClick={() => handleAbsentToggle(result.id, stu.id)}
                                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                                    isAbsent
                                      ? 'bg-red-600 text-white shadow-xs'
                                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                  }`}
                                  title={isAbsent ? 'Unmark absent' : 'Mark absent (or press "A")'}
                                >
                                  {isAbsent ? 'Abs' : 'A'}
                                </button>
                              </div>
                            ) : (
                              /* Read-only cell */
                              <div className="text-center font-bold text-xs py-1">
                                {isAbsent ? (
                                  <span className="inline-block px-2 py-0.5 rounded bg-red-100 text-red-700 text-[10px]">
                                    Absent
                                  </span>
                                ) : numMarks !== null ? (
                                  <span
                                    className={
                                      isPassing
                                        ? 'text-emerald-700'
                                        : isFailing
                                          ? 'text-rose-700'
                                          : 'text-dark-primary'
                                    }
                                  >
                                    {numMarks}
                                  </span>
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}

                      {/* Summary: Total Marks */}
                      <td className="py-2 px-2 text-center bg-slate-50/60 border-r border-slate-200 font-bold text-xs">
                        <span className="text-dark-primary">{studentObtainedTotal}</span>
                        <span className="text-[10px] text-dark-muted font-normal">
                          {' '}
                          / {studentMaxTotal}
                        </span>
                      </td>

                      {/* Summary: Percentage */}
                      <td className="py-2 px-2 text-center bg-slate-50/60 border-r border-slate-200 font-black text-xs">
                        {studentMaxTotal > 0
                          ? `${((studentObtainedTotal / studentMaxTotal) * 100).toFixed(1)}%`
                          : '—'}
                      </td>

                      {/* Summary: Pass/Fail */}
                      <td className="py-2 px-2 text-center bg-slate-50/60">
                        {hasAnyFail ? (
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700">
                            Fail
                          </span>
                        ) : allSubjectsEntered ? (
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Pass
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-dark-muted">
                            Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Zero Marks Absent Confirmation Modal */}
      {zeroConfirmModal && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleKeepZeroPresent();
          }}
        >
          <div className="bg-white rounded-2xl border border-amber-200 shadow-2xl w-full max-w-md p-5 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-lg shrink-0">
                <i className="fas fa-user-clock" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-dark-primary">
                  Was this student absent?
                </h3>
                <p className="text-xs text-dark-muted mt-1 leading-relaxed">
                  You entered <span className="font-black text-dark-primary">0 marks</span> for{' '}
                  <span className="font-bold text-dark-primary">{zeroConfirmModal.studentName}</span>{' '}
                  in <span className="font-bold text-dark-primary">{zeroConfirmModal.subjectName}</span>.
                  It is rare for a student to attend an exam and score zero.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 px-3.5 py-2.5 text-[11px] text-amber-900 leading-relaxed">
              <i className="fas fa-circle-info mr-1.5 text-amber-600" />
              Absent students are excluded from the <span className="font-bold">Deviation Heatmap</span> and class averages. Keeping <span className="font-bold">0 (Present)</span> counts in the calculation and can distort variance.
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleKeepZeroPresent}
                className="px-3.5 py-2 text-xs font-bold rounded-xl border border-light-border text-dark-muted hover:text-dark-primary hover:bg-slate-50 transition-all cursor-pointer"
              >
                No, Keep 0 (Present)
              </button>
              <button
                type="button"
                onClick={handleConfirmZeroAsAbsent}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <i className="fas fa-user-slash text-[11px]" />
                <span>Yes, Mark Absent</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Fill Modal */}
      {showQuickFillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-dark-primary flex items-center gap-2">
                <i className="fas fa-magic text-emerald-600" />
                <span>Quick Fill Marks</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowQuickFillModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <i className="fas fa-times" />
              </button>
            </div>

            <p className="text-xs text-dark-muted">
              Fills all unentered student marks for the selected subject at once.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-dark-slate mb-1">
                  Target Subject
                </label>
                <select
                  value={quickFillSubjectId}
                  onChange={(e) => setQuickFillSubjectId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-light-border rounded-xl bg-white focus:ring-2 focus:ring-emerald-300 outline-none"
                >
                  {results
                    .filter((r) => Boolean(canEditMap[r.id] ?? canEditMap[String(r.id)]))
                    .map((r, idx) => (
                      <option key={r.id} value={r.id}>
                        {subjects[idx]?.name || `Subject #${r.subject_id}`} (Max: {r.max_marks})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-dark-slate mb-1">
                  Score to Fill
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={quickFillValue}
                  onChange={(e) => setQuickFillValue(e.target.value)}
                  placeholder="e.g. 80"
                  className="w-full px-3 py-2 text-xs border border-light-border rounded-xl bg-white focus:ring-2 focus:ring-emerald-300 outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-light-border">
              <button
                type="button"
                onClick={() => setShowQuickFillModal(false)}
                className="px-3.5 py-1.5 text-xs font-bold rounded-xl border border-light-border text-dark-muted hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleQuickFill}
                disabled={quickFillValue === ''}
                className="px-4 py-1.5 text-xs font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-all disabled:opacity-50 cursor-pointer shadow-xs"
              >
                Apply Fill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamResultsEntryGrid;
