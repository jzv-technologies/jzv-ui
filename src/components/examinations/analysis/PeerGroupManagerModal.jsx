// src/components/examinations/analysis/PeerGroupManagerModal.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { showToast } from '../../../utils/toast';
import {
  resolvePeerGroupsForSchedule,
  savePeerGroupsForScope,
  resetExamOverrideToDefault,
} from './peerGroupUtils';

const PeerGroupManagerModal = ({
  isOpen,
  onClose,
  schedules = [],
  activeSchedule = null,
  classes = [],
  allPeerGroups = [],
  allPeerGroupClasses = [],
  onSaved = () => {},
}) => {
  // 'default' | 'override'
  const [scopeTab, setScopeTab] = useState('default');
  const [draftGroups, setDraftGroups] = useState([]);
  const [hasCustomDraft, setHasCustomDraft] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [copySourceScheduleId, setCopySourceScheduleId] = useState('');
  const [saving, setSaving] = useState(false);

  // Resolve default & active exam configurations
  const defaultResolved = useMemo(
    () => resolvePeerGroupsForSchedule(allPeerGroups, allPeerGroupClasses, null),
    [allPeerGroups, allPeerGroupClasses]
  );

  const activeResolved = useMemo(
    () => resolvePeerGroupsForSchedule(allPeerGroups, allPeerGroupClasses, activeSchedule?.id),
    [allPeerGroups, allPeerGroupClasses, activeSchedule?.id]
  );

  // Schedules that have their own custom override (for Copy From Exam dropdown)
  const schedulesWithOverrides = useMemo(() => {
    const idsWithOverride = new Set(
      allPeerGroups.filter((g) => g.schedule_id !== null).map((g) => String(g.schedule_id))
    );
    return schedules.filter(
      (s) =>
        idsWithOverride.has(String(s.id)) &&
        String(s.id) !== String(activeSchedule?.id)
    );
  }, [allPeerGroups, schedules, activeSchedule?.id]);

  // Sync draft when modal opens or tab switches
  useEffect(() => {
    if (!isOpen) return;
    if (scopeTab === 'default') {
      setDraftGroups(
        defaultResolved.groups.map((g, idx) => ({
          tempId: g.id || `def_${idx}`,
          name: g.name,
          classIds: [...g.classIds],
        }))
      );
      setHasCustomDraft(true);
    } else {
      if (activeResolved.isOverride) {
        setDraftGroups(
          activeResolved.groups.map((g, idx) => ({
            tempId: g.id || `ovr_${idx}`,
            name: g.name,
            classIds: [...g.classIds],
          }))
        );
        setHasCustomDraft(true);
      } else {
        setDraftGroups([]);
        setHasCustomDraft(false);
      }
    }
    setNewGroupName('');
  }, [isOpen, scopeTab, defaultResolved, activeResolved]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Map classId -> tempId of assigned group in current draft
  const assignedClassToGroup = {};
  draftGroups.forEach((g) => {
    g.classIds.forEach((cId) => {
      assignedClassToGroup[String(cId)] = g.tempId;
    });
  });

  const unassignedClasses = classes.filter((c) => !assignedClassToGroup[String(c.id)]);

  const handleAddGroup = (e) => {
    e?.preventDefault();
    const trimmed = newGroupName.trim();
    if (!trimmed) return;
    if (draftGroups.some((g) => g.name.toLowerCase() === trimmed.toLowerCase())) {
      showToast('A peer group with this name already exists', 'error');
      return;
    }
    setDraftGroups((prev) => [
      ...prev,
      { tempId: `new_${Date.now()}_${Math.random()}`, name: trimmed, classIds: [] },
    ]);
    setNewGroupName('');
    setHasCustomDraft(true);
  };

  const handleRenameGroup = (tempId, value) => {
    setDraftGroups((prev) =>
      prev.map((g) => (g.tempId === tempId ? { ...g, name: value } : g))
    );
  };

  const handleDeleteGroup = (tempId) => {
    setDraftGroups((prev) => prev.filter((g) => g.tempId !== tempId));
  };

  const handleToggleClassInGroup = (tempId, classId) => {
    const cId = String(classId);
    setDraftGroups((prev) =>
      prev.map((g) => {
        if (g.tempId === tempId) {
          const exists = g.classIds.includes(cId);
          return {
            ...g,
            classIds: exists ? g.classIds.filter((id) => id !== cId) : [...g.classIds, cId],
          };
        }
        // Remove from any other group so each class belongs to at most 1 peer group
        if (g.classIds.includes(cId)) {
          return { ...g, classIds: g.classIds.filter((id) => id !== cId) };
        }
        return g;
      })
    );
  };

  const handleStartOverrideFromDefault = () => {
    setDraftGroups(
      defaultResolved.groups.map((g, idx) => ({
        tempId: `clone_def_${idx}_${Date.now()}`,
        name: g.name,
        classIds: [...g.classIds],
      }))
    );
    setHasCustomDraft(true);
  };

  const handleCopyFromSchedule = () => {
    if (!copySourceScheduleId) return;
    const src = resolvePeerGroupsForSchedule(
      allPeerGroups,
      allPeerGroupClasses,
      copySourceScheduleId
    );
    setDraftGroups(
      src.groups.map((g, idx) => ({
        tempId: `clone_sched_${idx}_${Date.now()}`,
        name: g.name,
        classIds: [...g.classIds],
      }))
    );
    setHasCustomDraft(true);
    showToast('Copied peer group mapping into draft — click Save to apply', 'info');
  };

  const handleResetToDefault = async () => {
    if (!activeSchedule?.id) return;
    setSaving(true);
    try {
      await resetExamOverrideToDefault(activeSchedule.id);
      showToast(`${activeSchedule.name} reset to Default Peer Groups`, 'success');
      await onSaved();
      onClose();
    } catch (err) {
      console.error('Failed to reset peer group override:', err);
      showToast('Failed to reset peer groups: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    // Check duplicate names
    const names = draftGroups.map((g) => g.name.trim().toLowerCase()).filter(Boolean);
    if (new Set(names).size !== names.length) {
      showToast('Peer group names must be unique', 'error');
      return;
    }

    setSaving(true);
    try {
      const targetSchedId = scopeTab === 'default' ? null : activeSchedule?.id;
      await savePeerGroupsForScope(targetSchedId, draftGroups);
      showToast(
        scopeTab === 'default'
          ? 'Default Peer Groups saved (applies to all exams)'
          : `Custom Peer Groups saved for ${activeSchedule?.name}`,
        'success'
      );
      await onSaved();
      onClose();
    } catch (err) {
      console.error('Failed to save peer groups:', err);
      showToast('Failed to save peer groups: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl border border-light-border shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-base font-black text-dark-primary flex items-center gap-2">
              <i className="fas fa-layer-group text-violet-600" />
              <span>Peer Class Groups</span>
            </h3>
            <p className="text-[11px] text-dark-muted mt-0.5">
              Group age-comparable classes together so Peer Subject Gap (C1) only compares peers within the same group.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <i className="fas fa-times text-xs" />
          </button>
        </div>

        {/* Scope Switcher Tabs */}
        <div className="px-5 sm:px-6 pt-3 pb-2 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-white shrink-0">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setScopeTab('default')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                scopeTab === 'default'
                  ? 'bg-violet-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-dark-primary'
              }`}
            >
              <i className="fas fa-star text-[10px]" />
              <span>Default (All Exams)</span>
            </button>
            {activeSchedule && (
              <button
                type="button"
                onClick={() => setScopeTab('override')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  scopeTab === 'override'
                    ? 'bg-violet-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-dark-primary'
                }`}
              >
                <i className="fas fa-sliders text-[10px]" />
                <span>{activeSchedule.name} Override</span>
                {activeResolved.isOverride && (
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-amber-400 text-amber-950 font-black">
                    Custom
                  </span>
                )}
              </button>
            )}
          </div>

          {scopeTab === 'override' && activeResolved.isOverride && (
            <button
              type="button"
              onClick={handleResetToDefault}
              disabled={saving}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              <i className="fas fa-rotate-left mr-1" />
              Reset to Default
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {scopeTab === 'override' && !hasCustomDraft ? (
            <div className="bg-indigo-50/60 border border-indigo-200/80 rounded-2xl p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <i className="fas fa-check-double text-sm" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-dark-primary">
                    {activeSchedule?.name} is currently using Default Peer Groups
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    You only need an override if this exam has a different class grouping than your institution default.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleStartOverrideFromDefault}
                  className="px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-700 transition-all cursor-pointer shadow-xs"
                >
                  <i className="fas fa-pen-to-square mr-1.5" />
                  Customize from Default
                </button>

                {schedulesWithOverrides.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={copySourceScheduleId}
                      onChange={(e) => setCopySourceScheduleId(e.target.value)}
                      className="text-xs font-bold bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-dark-primary outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="">Copy from another exam...</option>
                      {schedulesWithOverrides.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleCopyFromSchedule}
                      disabled={!copySourceScheduleId}
                      className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 disabled:opacity-40 cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Add New Group Bar */}
              <form onSubmit={handleAddGroup} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="New peer group name (e.g. Junior 7–9, Middle 10–12, Senior 13–16)..."
                  className="flex-1 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-dark-primary outline-none focus:ring-2 focus:ring-violet-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-700 transition-all cursor-pointer shadow-xs shrink-0"
                >
                  <i className="fas fa-plus mr-1.5" />
                  Add Group
                </button>
              </form>

              {/* Copy helper inside Override editor */}
              {scopeTab === 'override' && schedulesWithOverrides.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2">
                  <span className="font-bold text-dark-muted">Copy mapping from exam:</span>
                  <select
                    value={copySourceScheduleId}
                    onChange={(e) => setCopySourceScheduleId(e.target.value)}
                    className="text-xs font-bold bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-dark-primary outline-none"
                  >
                    <option value="">Select exam...</option>
                    {schedulesWithOverrides.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleCopyFromSchedule}
                    disabled={!copySourceScheduleId}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 text-white font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Apply Copy
                  </button>
                </div>
              )}

              {/* Unassigned Classes Notice */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
                <div className="text-[11px] font-bold text-dark-muted mb-1.5">
                  Unassigned Classes ({unassignedClasses.length}) — click any class inside a group below to assign:
                </div>
                {unassignedClasses.length === 0 ? (
                  <span className="text-[11px] font-bold text-emerald-700">
                    <i className="fas fa-circle-check mr-1" />
                    All classes are assigned to a Peer Group.
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {unassignedClasses.map((cls) => (
                      <span
                        key={cls.id}
                        className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 text-slate-600"
                      >
                        {cls.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Group Cards */}
              {draftGroups.length === 0 ? (
                <div className="text-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <i className="fas fa-layer-group text-2xl text-slate-300 mb-2 block" />
                  <p className="text-xs font-bold text-dark-primary">No Peer Groups Yet</p>
                  <p className="text-[11px] text-dark-muted mt-0.5">
                    Add your first age/level group above and click classes to assign them.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {draftGroups.map((grp) => (
                    <div
                      key={grp.tempId}
                      className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={grp.name}
                          onChange={(e) => handleRenameGroup(grp.tempId, e.target.value)}
                          className="text-xs sm:text-sm font-black text-dark-primary bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 outline-none focus:ring-2 focus:ring-violet-500 flex-1 max-w-sm"
                        />
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-violet-700 bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-lg">
                            {grp.classIds.length} {grp.classIds.length === 1 ? 'class' : 'classes'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteGroup(grp.tempId)}
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                            title="Delete group"
                          >
                            <i className="fas fa-trash text-xs" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {classes.map((cls) => {
                          const cId = String(cls.id);
                          const isInThis = grp.classIds.includes(cId);
                          const isInOther = !isInThis && Boolean(assignedClassToGroup[cId]);
                          return (
                            <button
                              key={cId}
                              type="button"
                              onClick={() => handleToggleClassInGroup(grp.tempId, cId)}
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                                isInThis
                                  ? 'bg-violet-600 text-white border-violet-700 shadow-2xs'
                                  : isInOther
                                  ? 'bg-slate-50 text-slate-400 border-slate-200 hover:border-violet-300 hover:text-violet-700'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-violet-400 hover:bg-violet-50'
                              }`}
                              title={
                                isInThis
                                  ? 'Click to remove from this group'
                                  : isInOther
                                  ? 'Assigned to another group — click to move here'
                                  : 'Click to add to this group'
                              }
                            >
                              {isInThis && <i className="fas fa-check mr-1 text-[9px]" />}
                              {cls.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-light-border text-xs font-bold text-dark-muted hover:text-dark-primary hover:bg-white cursor-pointer"
          >
            Cancel
          </button>
          {(scopeTab === 'default' || hasCustomDraft) && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-700 transition-all cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1.5"
            >
              {saving && <i className="fas fa-spinner fa-spin text-xs" />}
              <span>
                {scopeTab === 'default' ? 'Save Default Peer Groups' : 'Save Exam Override'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

export default PeerGroupManagerModal;
