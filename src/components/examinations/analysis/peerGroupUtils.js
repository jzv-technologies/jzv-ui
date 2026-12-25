// src/components/examinations/analysis/peerGroupUtils.js
import { supabase } from '../../../utils/supabase';

/**
 * Fetch all peer groups and class assignments (both Default where schedule_id IS NULL
 * and exam-specific overrides).
 */
export const fetchAllPeerGroups = async () => {
  const [grpRes, clsRes] = await Promise.all([
    supabase
      .from('exam_peer_groups')
      .select('id, schedule_id, name, display_order')
      .order('display_order', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('exam_peer_group_classes')
      .select('id, peer_group_id, schedule_id, class_id'),
  ]);

  if (grpRes.error) throw grpRes.error;
  if (clsRes.error) throw clsRes.error;

  return {
    groups: grpRes.data || [],
    groupClasses: clsRes.data || [],
  };
};

/**
 * Resolve effective peer groups for a given exam schedule.
 * If the schedule has exam-specific groups, those are used (isOverride = true).
 * Otherwise, Default Peer Groups (schedule_id === null) are inherited automatically.
 */
export const resolvePeerGroupsForSchedule = (allGroups = [], allGroupClasses = [], scheduleId = null) => {
  const schedKey = scheduleId !== null && scheduleId !== undefined && scheduleId !== ''
    ? String(scheduleId)
    : null;

  const overrideGroups = schedKey
    ? allGroups.filter((g) => g.schedule_id !== null && String(g.schedule_id) === schedKey)
    : [];

  const isOverride = overrideGroups.length > 0;
  const activeRawGroups = isOverride
    ? overrideGroups
    : allGroups.filter((g) => g.schedule_id === null);

  const classIdsByGroup = {};
  (allGroupClasses || []).forEach((row) => {
    const gId = String(row.peer_group_id);
    if (!classIdsByGroup[gId]) classIdsByGroup[gId] = [];
    classIdsByGroup[gId].push(String(row.class_id));
  });

  const groups = activeRawGroups.map((g) => ({
    id: String(g.id),
    name: g.name,
    display_order: g.display_order ?? 0,
    classIds: classIdsByGroup[String(g.id)] || [],
  }));

  const classToGroupMap = {};
  groups.forEach((g) => {
    g.classIds.forEach((cId) => {
      classToGroupMap[String(cId)] = { id: g.id, name: g.name };
    });
  });

  return {
    isOverride,
    hasConfiguredGroups: groups.length > 0,
    groups,
    classToGroupMap,
  };
};

/**
 * Save a complete list of draft peer groups ({ name, classIds }) for either:
 *  - Default scope (scheduleId === null)
 *  - Exam-specific override scope (scheduleId = Number)
 */
export const savePeerGroupsForScope = async (scheduleId, draftGroups = []) => {
  const scopeSchedId =
    scheduleId !== null && scheduleId !== undefined && scheduleId !== '' ? Number(scheduleId) : null;

  // 1. Delete existing groups for this scope (ON DELETE CASCADE removes exam_peer_group_classes)
  let delQuery = supabase.from('exam_peer_groups').delete();
  delQuery = scopeSchedId === null ? delQuery.is('schedule_id', null) : delQuery.eq('schedule_id', scopeSchedId);
  const { error: delErr } = await delQuery;
  if (delErr) throw delErr;

  const cleaned = draftGroups
    .map((g, idx) => ({
      name: String(g.name || '').trim(),
      display_order: idx,
      classIds: Array.from(new Set((g.classIds || []).map(String))),
    }))
    .filter((g) => g.name.length > 0);

  if (cleaned.length === 0) return;

  // 2. Insert peer groups
  const { data: insertedGroups, error: insGrpErr } = await supabase
    .from('exam_peer_groups')
    .insert(
      cleaned.map((g) => ({
        schedule_id: scopeSchedId,
        name: g.name,
        display_order: g.display_order,
      }))
    )
    .select('id, name, display_order');

  if (insGrpErr) throw insGrpErr;

  // Map inserted IDs back by display_order
  const idByOrder = {};
  (insertedGroups || []).forEach((g) => {
    idByOrder[g.display_order] = g.id;
  });

  // 3. Insert class assignments (deduped across groups so each class belongs to at most 1 group)
  const seenClasses = new Set();
  const classRows = [];
  cleaned.forEach((g) => {
    const peerGroupId = idByOrder[g.display_order];
    if (!peerGroupId) return;
    g.classIds.forEach((cId) => {
      if (seenClasses.has(cId)) return;
      seenClasses.add(cId);
      classRows.push({
        peer_group_id: peerGroupId,
        schedule_id: scopeSchedId,
        class_id: Number(cId),
      });
    });
  });

  if (classRows.length > 0) {
    const { error: insClsErr } = await supabase
      .from('exam_peer_group_classes')
      .insert(classRows);
    if (insClsErr) throw insClsErr;
  }
};

/**
 * Remove exam-specific peer group override so the exam inherits Default Peer Groups again.
 */
export const resetExamOverrideToDefault = async (scheduleId) => {
  if (!scheduleId) return;
  const { error } = await supabase
    .from('exam_peer_groups')
    .delete()
    .eq('schedule_id', Number(scheduleId));
  if (error) throw error;
};
