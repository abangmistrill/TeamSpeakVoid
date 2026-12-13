import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Clock,
  Code2,
  FileSpreadsheet,
  FileText,
  PieChart,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';
import { computeSessionDurationMinutes } from '../utils/databaseEngine';

interface QueryTableDef {
  id: string;
  code: string;
  title: string;
  sql: string;
  columns: { key: string; label: string; align?: 'left' | 'right' }[];
  rows: Record<string, string | number>[];
}

export const AnalyticsView: React.FC = () => {
  const { db, selectedServerId, connectedServerId, setActiveViewMode, addToast } = useVoipStore();
  const [filterServerId, setFilterServerId] = useState<number | 'ALL'>(
    connectedServerId ?? selectedServerId ?? 1
  );
  const [selectedQueryId, setSelectedQueryId] = useState<string>('Q16');
  const [showSql, setShowSql] = useState<boolean>(false);

  const sessions = useMemo(
    () =>
      filterServerId === 'ALL'
        ? db.client_session
        : db.client_session.filter((s) => s.server_id === filterServerId),
    [db.client_session, filterServerId]
  );

  const clients = useMemo(
    () =>
      filterServerId === 'ALL'
        ? db.client
        : db.client.filter((c) => c.server_id === filterServerId),
    [db.client, filterServerId]
  );

  const channels = useMemo(
    () =>
      filterServerId === 'ALL'
        ? db.channel
        : db.channel.filter((c) => c.server_id === filterServerId),
    [db.channel, filterServerId]
  );

  const files = useMemo(() => {
    const channelIds = new Set(channels.map((c) => c.channel_id));
    return db.channel_file.filter((f) => channelIds.has(f.channel_id));
  }, [db.channel_file, channels]);

  const stats = useMemo(() => {
    const totalAttempts = sessions.length;
    const successCount = sessions.filter((s) => s.connection_result === 'SUCCESS').length;
    const rejectedCount = totalAttempts - successCount;
    const totalVoiceSeconds = sessions.reduce((sum, s) => sum + s.voice_seconds, 0);
    const activeSessions = sessions.filter(
      (s) => s.connection_result === 'SUCCESS' && s.disconnect_time === null
    ).length;

    const closedDurations = sessions
      .map(computeSessionDurationMinutes)
      .filter((d): d is number => d !== null && d > 0);
    const avgDuration =
      closedDurations.length > 0
        ? (closedDurations.reduce((a, b) => a + b, 0) / closedDurations.length).toFixed(1)
        : '0.0';
    const minDuration = closedDurations.length > 0 ? Math.min(...closedDurations) : 0;
    const maxDuration = closedDurations.length > 0 ? Math.max(...closedDurations) : 0;

    return {
      totalAttempts,
      successCount,
      rejectedCount,
      totalVoiceHours: (totalVoiceSeconds / 3600).toFixed(2),
      activeSessions,
      avgDuration,
      minDuration,
      maxDuration,
      totalClients: clients.length,
      totalChannels: channels.length,
    };
  }, [sessions, clients.length, channels.length]);

  const monthlyTrends = useMemo(() => {
    const map = new Map<string, { month: string; success: number; rejected: number; voiceSec: number }>();
    for (const s of sessions) {
      const month = s.connect_time.slice(0, 7);
      const entry = map.get(month) ?? { month, success: 0, rejected: 0, voiceSec: 0 };
      if (s.connection_result === 'SUCCESS') entry.success += 1;
      else entry.rejected += 1;
      entry.voiceSec += s.voice_seconds;
      map.set(month, entry);
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [sessions]);

  const rejectionBreakdown = useMemo(() => {
    const counts = { REJECTED_BAN: 0, REJECTED_FULL: 0, WRONG_PASSWORD: 0 };
    for (const s of sessions) {
      if (s.connection_result === 'REJECTED_BAN') counts.REJECTED_BAN += 1;
      else if (s.connection_result === 'REJECTED_FULL') counts.REJECTED_FULL += 1;
      else if (s.connection_result === 'WRONG_PASSWORD') counts.WRONG_PASSWORD += 1;
    }
    return [
      { label: 'REJECTED_BAN', count: counts.REJECTED_BAN, color: '#E45B65' },
      { label: 'WRONG_PASSWORD', count: counts.WRONG_PASSWORD, color: '#F5B942' },
      { label: 'REJECTED_FULL', count: counts.REJECTED_FULL, color: '#68B9FF' },
    ];
  }, [sessions]);

  const slotDistribution = useMemo(() => {
    let pagi = 0;
    let siang = 0;
    let malam = 0;
    for (const s of sessions) {
      if (s.connection_result !== 'SUCCESS') continue;
      const h = Number(s.connect_time.slice(11, 13));
      if (h >= 5 && h <= 11) pagi += 1;
      else if (h >= 12 && h <= 17) siang += 1;
      else malam += 1;
    }
    return [
      { label: '1. Pagi (05:00 – 11:59)', count: pagi, color: '#68B9FF' },
      { label: '2. Siang-Sore (12:00 – 17:59)', count: siang, color: '#F5B942' },
      { label: '3. Malam (18:00 – 04:59)', count: malam, color: '#38C77B' },
    ];
  }, [sessions]);

  const channelActivityChart = useMemo(() => {
    return channels
      .map((ch) => {
        const chats = db.chat_message.filter((m) => m.channel_id === ch.channel_id).length;
        const uploads = db.channel_file.filter((f) => f.channel_id === ch.channel_id).length;
        return { name: ch.channel_name, chats, uploads, total: chats + uploads };
      })
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [channels, db.chat_message, db.channel_file]);

  const queryTables: QueryTableDef[] = useMemo(() => {
    const q16Rows = monthlyTrends.map((m) => {
      const total = m.success + m.rejected;
      return {
        bulan: m.month,
        total_percobaan: total,
        berhasil: m.success,
        ditolak: m.rejected,
        persen_ditolak: `${total > 0 ? ((100 * m.rejected) / total).toFixed(1) : '0.0'}%`,
        jam_bicara: (m.voiceSec / 3600).toFixed(2),
      };
    });

    const clientStatsMap = new Map<
      number,
      { nickname: string; count: number; totalMin: number; voiceSec: number }
    >();
    for (const s of sessions) {
      if (s.connection_result !== 'SUCCESS') continue;
      const cl = db.client.find((c) => c.client_id === s.client_id);
      const cur = clientStatsMap.get(s.client_id) ?? {
        nickname: cl?.nickname ?? `Client #${s.client_id}`,
        count: 0,
        totalMin: 0,
        voiceSec: 0,
      };
      cur.count += 1;
      cur.totalMin += computeSessionDurationMinutes(s) ?? 0;
      cur.voiceSec += s.voice_seconds;
      clientStatsMap.set(s.client_id, cur);
    }
    const q17Rows = Array.from(clientStatsMap.values())
      .sort((a, b) => b.count - a.count || b.totalMin - a.totalMin)
      .map((c) => ({
        nickname: c.nickname,
        koneksi_berhasil: c.count,
        jam_online: (c.totalMin / 60).toFixed(1),
        rata2_menit_per_sesi: c.count > 0 ? (c.totalMin / c.count).toFixed(1) : '0.0',
        menit_bicara: (c.voiceSec / 60).toFixed(1),
      }));

    const rejMap = new Map<string, { bulan: string; jenis: string; jumlah: number }>();
    for (const s of sessions) {
      if (s.connection_result === 'SUCCESS') continue;
      const bulan = s.connect_time.slice(0, 7);
      const key = `${bulan}__${s.connection_result}`;
      const cur = rejMap.get(key) ?? { bulan, jenis: s.connection_result, jumlah: 0 };
      cur.jumlah += 1;
      rejMap.set(key, cur);
    }
    const q18Rows = Array.from(rejMap.values())
      .sort((a, b) => a.bulan.localeCompare(b.bulan) || b.jumlah - a.jumlah)
      .map((r) => ({
        bulan: r.bulan,
        jenis_penolakan: r.jenis,
        jumlah: r.jumlah,
      }));

    const slotMap = new Map<
      string,
      { slot: string; count: number; totalMin: number; closedCount: number; voiceSec: number }
    >();
    for (const s of sessions) {
      if (s.connection_result !== 'SUCCESS') continue;
      const hour = Number(s.connect_time.slice(11, 13));
      const slot =
        hour >= 5 && hour <= 11
          ? '1. Pagi (05-11)'
          : hour >= 12 && hour <= 17
          ? '2. Siang-Sore (12-17)'
          : '3. Malam (18-04)';
      const cur = slotMap.get(slot) ?? {
        slot,
        count: 0,
        totalMin: 0,
        closedCount: 0,
        voiceSec: 0,
      };
      cur.count += 1;
      const dur = computeSessionDurationMinutes(s);
      if (dur !== null) {
        cur.totalMin += dur;
        cur.closedCount += 1;
      }
      cur.voiceSec += s.voice_seconds;
      slotMap.set(slot, cur);
    }
    const q19Rows = Array.from(slotMap.values())
      .sort((a, b) => a.slot.localeCompare(b.slot))
      .map((r) => ({
        slot_waktu: r.slot,
        jumlah_koneksi: r.count,
        rata2_durasi_menit: r.closedCount > 0 ? (r.totalMin / r.closedCount).toFixed(1) : '0.0',
        rata2_menit_bicara: r.count > 0 ? (r.voiceSec / 60 / r.count).toFixed(1) : '0.0',
      }));

    const q20Rows = channelActivityChart.map((r) => ({
      channel_name: r.name,
      total_aktivitas: r.total,
      jumlah_chat: r.chats,
      jumlah_upload: r.uploads,
    }));

    const dayMap = new Map<string, { tanggal: string; hari: string; count: number; voiceSec: number }>();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    for (const s of sessions) {
      if (s.connection_result !== 'SUCCESS') continue;
      const tanggal = s.connect_time.slice(0, 10);
      const dObj = new Date(`${tanggal}T00:00:00`);
      const hari = Number.isNaN(dObj.getTime()) ? '—' : dayNames[dObj.getDay()];
      const cur = dayMap.get(tanggal) ?? { tanggal, hari, count: 0, voiceSec: 0 };
      cur.count += 1;
      cur.voiceSec += s.voice_seconds;
      dayMap.set(tanggal, cur);
    }
    const q21Rows = Array.from(dayMap.values())
      .filter((d) => d.count >= 2)
      .sort((a, b) => b.count - a.count || b.voiceSec - a.voiceSec)
      .slice(0, 8)
      .map((d) => ({
        tanggal: d.tanggal,
        hari: d.hari,
        koneksi_berhasil: d.count,
        menit_bicara: (d.voiceSec / 60).toFixed(1),
      }));

    const failMap = new Map<
      number,
      {
        nickname: string;
        total: number;
        ban: number;
        full: number;
        wrongPwd: number;
        lastAttempt: string;
      }
    >();
    for (const s of sessions) {
      if (s.connection_result === 'SUCCESS') continue;
      const cl = db.client.find((c) => c.client_id === s.client_id);
      const cur = failMap.get(s.client_id) ?? {
        nickname: cl?.nickname ?? `Client #${s.client_id}`,
        total: 0,
        ban: 0,
        full: 0,
        wrongPwd: 0,
        lastAttempt: s.connect_time,
      };
      cur.total += 1;
      if (s.connection_result === 'REJECTED_BAN') cur.ban += 1;
      if (s.connection_result === 'REJECTED_FULL') cur.full += 1;
      if (s.connection_result === 'WRONG_PASSWORD') cur.wrongPwd += 1;
      if (s.connect_time > cur.lastAttempt) cur.lastAttempt = s.connect_time;
      failMap.set(s.client_id, cur);
    }
    const q22Rows = Array.from(failMap.values())
      .sort((a, b) => b.total - a.total || a.nickname.localeCompare(b.nickname))
      .map((f) => ({
        nickname: f.nickname,
        total_gagal: f.total,
        ditolak_ban: f.ban,
        server_penuh: f.full,
        salah_password: f.wrongPwd,
        percobaan_terakhir: f.lastAttempt,
      }));

    const mediaMap = new Map<string, { type: string; count: number; bytes: number }>();
    for (const f of files) {
      const cur = mediaMap.get(f.media_type) ?? { type: f.media_type, count: 0, bytes: 0 };
      cur.count += 1;
      cur.bytes += f.file_size;
      mediaMap.set(f.media_type, cur);
    }
    const q13Rows = Array.from(mediaMap.values())
      .sort((a, b) => b.count - a.count)
      .map((m) => ({
        media_type: m.type,
        jumlah_berkas: m.count,
        total_kb: (m.bytes / 1024).toFixed(1),
        rata2_kb: (m.bytes / 1024 / m.count).toFixed(1),
      }));

    const uploaderMap = new Map<
      number,
      { nickname: string; count: number; bytes: number; lastUpload: string }
    >();
    for (const f of files) {
      const cl = db.client.find((c) => c.client_id === f.client_id);
      const cur = uploaderMap.get(f.client_id) ?? {
        nickname: cl?.nickname ?? `Client #${f.client_id}`,
        count: 0,
        bytes: 0,
        lastUpload: f.uploaded_at,
      };
      cur.count += 1;
      cur.bytes += f.file_size;
      if (f.uploaded_at > cur.lastUpload) cur.lastUpload = f.uploaded_at;
      uploaderMap.set(f.client_id, cur);
    }
    const q23Rows = Array.from(uploaderMap.values())
      .sort((a, b) => b.bytes - a.bytes)
      .map((u) => ({
        nickname: u.nickname,
        jumlah_berkas: u.count,
        total_mb: (u.bytes / 1048576).toFixed(2),
        unggahan_terakhir: u.lastUpload,
      }));

    const q12Rows = [
      {
        total_percobaan: stats.totalAttempts,
        koneksi_berhasil: stats.successCount,
        koneksi_ditolak: stats.rejectedCount,
        total_jam_bicara: stats.totalVoiceHours,
        rata2_durasi_menit: stats.avgDuration,
        terpendek_menit: stats.minDuration,
        terpanjang_menit: stats.maxDuration,
      },
    ];

    return [
      {
        id: 'Q16',
        code: 'Q16',
        title: 'Tren Koneksi Per Bulan (Query 5.1)',
        sql: `SELECT DATE_FORMAT(connect_time, '%Y-%m') AS bulan, COUNT(*) AS total_percobaan,\n  SUM(connection_result = 'SUCCESS') AS berhasil, SUM(connection_result <> 'SUCCESS') AS ditolak,\n  ROUND(100 * SUM(connection_result <> 'SUCCESS') / COUNT(*), 1) AS persen_ditolak,\n  ROUND(SUM(voice_seconds) / 3600, 2) AS jam_bicara\nFROM client_session GROUP BY bulan ORDER BY bulan;`,
        columns: [
          { key: 'bulan', label: 'Bulan' },
          { key: 'total_percobaan', label: 'Total Percobaan', align: 'right' },
          { key: 'berhasil', label: 'Berhasil', align: 'right' },
          { key: 'ditolak', label: 'Ditolak', align: 'right' },
          { key: 'persen_ditolak', label: 'Persen Ditolak', align: 'right' },
          { key: 'jam_bicara', label: 'Jam Bicara', align: 'right' },
        ],
        rows: q16Rows,
      },
      {
        id: 'Q17',
        code: 'Q17',
        title: 'Client Paling Aktif (Query 5.2)',
        sql: `SELECT c.nickname, COUNT(*) AS koneksi_berhasil,\n  ROUND(SUM(TIMESTAMPDIFF(MINUTE, s.connect_time, s.disconnect_time)) / 60, 1) AS jam_online,\n  ROUND(AVG(TIMESTAMPDIFF(MINUTE, s.connect_time, s.disconnect_time)), 1) AS rata2_menit_per_sesi,\n  ROUND(SUM(s.voice_seconds) / 60, 1) AS menit_bicara\nFROM client_session s JOIN client c ON c.client_id = s.client_id\nWHERE s.connection_result = 'SUCCESS' GROUP BY c.client_id, c.nickname ORDER BY koneksi_berhasil DESC;`,
        columns: [
          { key: 'nickname', label: 'Nickname' },
          { key: 'koneksi_berhasil', label: 'Koneksi Berhasil', align: 'right' },
          { key: 'jam_online', label: 'Jam Online', align: 'right' },
          { key: 'rata2_menit_per_sesi', label: 'Rata2 Menit/Sesi', align: 'right' },
          { key: 'menit_bicara', label: 'Menit Bicara', align: 'right' },
        ],
        rows: q17Rows,
      },
      {
        id: 'Q18',
        code: 'Q18',
        title: 'Jenis Penolakan Koneksi Per Bulan (Query 5.3)',
        sql: `SELECT DATE_FORMAT(connect_time, '%Y-%m') AS bulan, connection_result AS jenis_penolakan, COUNT(*) AS jumlah\nFROM client_session WHERE connection_result <> 'SUCCESS'\nGROUP BY bulan, jenis_penolakan ORDER BY bulan, jumlah DESC;`,
        columns: [
          { key: 'bulan', label: 'Bulan' },
          { key: 'jenis_penolakan', label: 'Jenis Penolakan' },
          { key: 'jumlah', label: 'Jumlah', align: 'right' },
        ],
        rows: q18Rows,
      },
      {
        id: 'Q19',
        code: 'Q19',
        title: 'Pola Waktu Penggunaan (Query 5.4)',
        sql: `SELECT CASE WHEN HOUR(connect_time) BETWEEN 5 AND 11 THEN '1. Pagi (05-11)'\n  WHEN HOUR(connect_time) BETWEEN 12 AND 17 THEN '2. Siang-Sore (12-17)' ELSE '3. Malam (18-04)' END AS slot_waktu,\n  COUNT(*) AS jumlah_koneksi, ROUND(AVG(durasi), 1) AS rata2_durasi_menit, ROUND(AVG(voice_seconds)/60, 1) AS rata2_menit_bicara\nFROM client_session WHERE connection_result = 'SUCCESS' GROUP BY slot_waktu;`,
        columns: [
          { key: 'slot_waktu', label: 'Slot Waktu' },
          { key: 'jumlah_koneksi', label: 'Jumlah Koneksi', align: 'right' },
          { key: 'rata2_durasi_menit', label: 'Rata2 Durasi (m)', align: 'right' },
          { key: 'rata2_menit_bicara', label: 'Rata2 Bicara (m)', align: 'right' },
        ],
        rows: q19Rows,
      },
      {
        id: 'Q20',
        code: 'Q20',
        title: 'Channel Paling Ramai: Chat + Upload (Query 5.5)',
        sql: `SELECT ch.channel_name, COUNT(*) AS total_aktivitas, SUM(a.jenis='CHAT') AS jumlah_chat, SUM(a.jenis='FILE') AS jumlah_upload\nFROM (SELECT channel_id, 'CHAT' AS jenis FROM chat_message UNION ALL SELECT channel_id, 'FILE' AS jenis FROM channel_file) a\nJOIN channel ch ON ch.channel_id = a.channel_id GROUP BY ch.channel_id, ch.channel_name ORDER BY total_aktivitas DESC;`,
        columns: [
          { key: 'channel_name', label: 'Channel Name' },
          { key: 'total_aktivitas', label: 'Total Aktivitas', align: 'right' },
          { key: 'jumlah_chat', label: 'Jumlah Chat', align: 'right' },
          { key: 'jumlah_upload', label: 'Jumlah Upload', align: 'right' },
        ],
        rows: q20Rows,
      },
      {
        id: 'Q21',
        code: 'Q21',
        title: 'Hari Tersibuk (Query 5.6)',
        sql: `SELECT DATE(connect_time) AS tanggal, DAYNAME(connect_time) AS hari, COUNT(*) AS koneksi_berhasil,\n  ROUND(SUM(voice_seconds) / 60, 1) AS menit_bicara\nFROM client_session WHERE connection_result = 'SUCCESS' GROUP BY tanggal, hari HAVING COUNT(*) >= 2 ORDER BY koneksi_berhasil DESC;`,
        columns: [
          { key: 'tanggal', label: 'Tanggal' },
          { key: 'hari', label: 'Hari' },
          { key: 'koneksi_berhasil', label: 'Koneksi Berhasil', align: 'right' },
          { key: 'menit_bicara', label: 'Menit Bicara', align: 'right' },
        ],
        rows: q21Rows,
      },
      {
        id: 'Q22',
        code: 'Q22',
        title: 'Client Percobaan Koneksi Gagal (Query 5.7)',
        sql: `SELECT c.nickname, COUNT(*) AS total_gagal, SUM(s.connection_result='REJECTED_BAN') AS ditolak_ban,\n  SUM(s.connection_result='REJECTED_FULL') AS server_penuh, SUM(s.connection_result='WRONG_PASSWORD') AS salah_password,\n  MAX(s.connect_time) AS percobaan_terakhir\nFROM client_session s JOIN client c ON c.client_id = s.client_id WHERE s.connection_result <> 'SUCCESS' GROUP BY c.client_id ORDER BY total_gagal DESC;`,
        columns: [
          { key: 'nickname', label: 'Nickname' },
          { key: 'total_gagal', label: 'Total Gagal', align: 'right' },
          { key: 'ditolak_ban', label: 'Ditolak Ban', align: 'right' },
          { key: 'server_penuh', label: 'Server Penuh', align: 'right' },
          { key: 'salah_password', label: 'Salah Password', align: 'right' },
          { key: 'percobaan_terakhir', label: 'Percobaan Terakhir', align: 'right' },
        ],
        rows: q22Rows,
      },
      {
        id: 'Q23',
        code: 'Q23',
        title: 'Kontributor Berkas / Storage (Query 5.8)',
        sql: `SELECT c.nickname, COUNT(*) AS jumlah_berkas, ROUND(SUM(f.file_size)/1048576, 2) AS total_mb, MAX(f.uploaded_at) AS unggahan_terakhir\nFROM channel_file f JOIN client c ON c.client_id = f.client_id GROUP BY c.client_id, c.nickname ORDER BY total_mb DESC;`,
        columns: [
          { key: 'nickname', label: 'Nickname' },
          { key: 'jumlah_berkas', label: 'Jumlah Berkas', align: 'right' },
          { key: 'total_mb', label: 'Total MB', align: 'right' },
          { key: 'unggahan_terakhir', label: 'Unggahan Terakhir', align: 'right' },
        ],
        rows: q23Rows,
      },
      {
        id: 'Q13',
        code: 'Q13',
        title: 'Statistik Berkas per Media Type (Query 4.13)',
        sql: `SELECT media_type, COUNT(*) AS jumlah_berkas, ROUND(SUM(file_size)/1024, 1) AS total_kb, ROUND(AVG(file_size)/1024, 1) AS rata2_kb\nFROM channel_file GROUP BY media_type ORDER BY jumlah_berkas DESC;`,
        columns: [
          { key: 'media_type', label: 'Media Type' },
          { key: 'jumlah_berkas', label: 'Jumlah Berkas', align: 'right' },
          { key: 'total_kb', label: 'Total KB', align: 'right' },
          { key: 'rata2_kb', label: 'Rata2 KB', align: 'right' },
        ],
        rows: q13Rows,
      },
      {
        id: 'Q12',
        code: 'Q12',
        title: 'Ringkasan Transaksi Koneksi (Query 4.12)',
        sql: `SELECT COUNT(*) AS total_percobaan, SUM(connection_result='SUCCESS') AS koneksi_berhasil,\n  SUM(connection_result<>'SUCCESS') AS koneksi_ditolak, ROUND(SUM(voice_seconds)/3600, 2) AS total_jam_bicara\nFROM client_session;`,
        columns: [
          { key: 'total_percobaan', label: 'Total Percobaan', align: 'right' },
          { key: 'koneksi_berhasil', label: 'Berhasil', align: 'right' },
          { key: 'koneksi_ditolak', label: 'Ditolak', align: 'right' },
          { key: 'total_jam_bicara', label: 'Total Jam Bicara', align: 'right' },
          { key: 'rata2_durasi_menit', label: 'Rata2 (m)', align: 'right' },
          { key: 'terpendek_menit', label: 'Min (m)', align: 'right' },
          { key: 'terpanjang_menit', label: 'Max (m)', align: 'right' },
        ],
        rows: q12Rows,
      },
    ];
  }, [sessions, monthlyTrends, channelActivityChart, files, db.client, stats]);

  const activeTable = queryTables.find((t) => t.id === selectedQueryId) ?? queryTables[0];

  const maxMonthlyTotal = Math.max(1, ...monthlyTrends.map((m) => m.success + m.rejected));
  const maxChannelTotal = Math.max(1, ...channelActivityChart.map((c) => c.total));
  const totalRejections = Math.max(
    1,
    rejectionBreakdown.reduce((s, r) => s + r.count, 0)
  );
  const totalSlots = Math.max(
    1,
    slotDistribution.reduce((s, d) => s + d.count, 0)
  );

  const handleExportCsv = () => {
    const header = activeTable.columns.map((c) => `"${c.label}"`).join(',');
    const lines = activeTable.rows.map((r) =>
      activeTable.columns.map((c) => `"${String(r[c.key] ?? '').replace(/"/g, '""')}"`).join(',')
    );
    const csv = [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teamspeak_${activeTable.code.toLowerCase()}_results.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    addToast('CSV Exported', `Exported ${activeTable.code} (${activeTable.rows.length} rows).`, 'success');
  };

  // Compute SVG Donut segments for Rejection Breakdown
  const donutSegments = useMemo(() => {
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return rejectionBreakdown.map((item) => {
      const len = (item.count / totalRejections) * circumference;
      const seg = { ...item, dashArray: `${len} ${circumference}`, dashOffset: -offset };
      offset += len;
      return seg;
    });
  }, [rejectionBreakdown, totalRejections]);

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[var(--ts-bg-main)]">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveViewMode(connectedServerId ? 'server' : 'home')}
              className="p-2 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] hover:border-[#4C8DFF]/60 text-[var(--ts-text-primary)] cursor-pointer"
              title="Back to Client View"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-lg font-semibold text-[var(--ts-text-primary)] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#4C8DFF]" />
                <span>Server & Session Analytics</span>
              </h1>
              <p className="text-xs text-[var(--ts-text-secondary)]">
                Diagram visual & tabel hasil analitik basis data (db_teamspeak_voip · Q12–Q23).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterServerId}
              onChange={(e) =>
                setFilterServerId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
              }
              className="h-8 px-3 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] text-xs text-[var(--ts-text-primary)] focus:outline-none focus:border-[#4C8DFF]"
            >
              <option value="ALL">All Virtual Servers ({db.virtual_server.length})</option>
              {db.virtual_server.map((s) => (
                <option key={s.server_id} value={s.server_id}>
                  {s.server_name} (:{s.server_port})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Clients', val: stats.totalClients, icon: Users },
            { label: 'Active Sessions', val: stats.activeSessions, icon: Clock },
            { label: 'Channels', val: stats.totalChannels, icon: FileText },
            { label: 'Successful Conn.', val: stats.successCount, icon: BarChart3 },
            { label: 'Rejected Conn.', val: stats.rejectedCount, icon: ShieldAlert },
            { label: 'Voice Hours', val: `${stats.totalVoiceHours}h`, icon: Clock },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] p-3.5"
            >
              <div className="text-[11px] text-[var(--ts-text-secondary)]">{m.label}</div>
              <div className="text-lg font-semibold font-mono-data text-[var(--ts-text-primary)] mt-1">
                {m.val}
              </div>
            </div>
          ))}
        </div>

        {/* Diagram Grid: 3 Analytical Diagrams */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Diagram 1: Monthly Connection Bar Chart (Q16) */}
          <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-[var(--ts-text-primary)] flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-[#4C8DFF]" />
                <span>Diagram Koneksi Bulanan (Q16)</span>
              </h2>
              <span className="text-[10px] font-mono-data text-[var(--ts-text-secondary)]">
                Avg {stats.avgDuration}m
              </span>
            </div>

            <div className="h-36 flex items-end justify-around gap-3 px-2 pt-4 pb-1 border-b border-[var(--ts-border)]">
              {monthlyTrends.map((m) => {
                const okPct = Math.max(8, Math.round((m.success / maxMonthlyTotal) * 100));
                const rejPct = m.rejected > 0 ? Math.max(6, Math.round((m.rejected / maxMonthlyTotal) * 100)) : 0;
                return (
                  <div key={m.month} className="flex flex-col items-center gap-1.5 flex-1 h-full justify-end">
                    <div className="flex items-end gap-1 h-24">
                      <div
                        className="w-5 rounded-t bg-[#4C8DFF]"
                        style={{ height: `${okPct}%` }}
                        title={`Berhasil: ${m.success}`}
                      />
                      <div
                        className="w-5 rounded-t bg-[#E45B65]"
                        style={{ height: `${rejPct}%` }}
                        title={`Ditolak: ${m.rejected}`}
                      />
                    </div>
                    <span className="text-[10px] font-mono-data text-[var(--ts-text-secondary)]">
                      {m.month}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[11px] text-[var(--ts-text-secondary)]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#4C8DFF]" /> Berhasil
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#E45B65]" /> Ditolak
              </span>
            </div>
          </div>

          {/* Diagram 2: Rejection Donut Chart (Q18 / Q22) */}
          <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-semibold text-[var(--ts-text-primary)] flex items-center gap-1.5">
                <PieChart className="w-3.5 h-3.5 text-[#E45B65]" />
                <span>Diagram Jenis Penolakan (Q18)</span>
              </h2>
              <span className="text-[10px] font-mono-data text-[var(--ts-text-secondary)]">
                {stats.rejectedCount} total
              </span>
            </div>

            <div className="flex items-center gap-4 my-auto py-2">
              <svg width="110" height="110" viewBox="0 0 110 110" className="shrink-0 -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r="42"
                  fill="none"
                  stroke="var(--ts-bg-main)"
                  strokeWidth="14"
                />
                {stats.rejectedCount > 0 &&
                  donutSegments.map((seg) => (
                    <circle
                      key={seg.label}
                      cx="55"
                      cy="55"
                      r="42"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="14"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                    />
                  ))}
              </svg>

              <div className="flex-1 space-y-2 text-xs">
                {rejectionBreakdown.map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] text-[var(--ts-text-primary)] truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-mono-data">{item.label}</span>
                    </span>
                    <span className="font-mono-data text-[11px] text-[var(--ts-text-secondary)]">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Diagram 3: Time Slot & Channel Activity Bars (Q19 & Q20) */}
          <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-[var(--ts-text-primary)] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#38C77B]" />
                <span>Diagram Pola Waktu & Channel (Q19/Q20)</span>
              </h2>
            </div>

            <div className="space-y-2.5">
              {slotDistribution.map((slot) => {
                const pct = Math.round((slot.count / totalSlots) * 100);
                return (
                  <div key={slot.label} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[var(--ts-text-primary)]">{slot.label}</span>
                      <span className="font-mono-data text-[var(--ts-text-secondary)]">
                        {slot.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded bg-[var(--ts-bg-main)] overflow-hidden">
                      <div
                        className="h-full rounded"
                        style={{ width: `${Math.max(4, pct)}%`, backgroundColor: slot.color }}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="pt-2 border-t border-[var(--ts-border)] space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
                  Top Channel Activity (Chat + File)
                </div>
                {channelActivityChart.slice(0, 3).map((ch) => (
                  <div key={ch.name} className="flex items-center gap-2 text-[11px]">
                    <span className="w-28 truncate text-[var(--ts-text-primary)]">{ch.name}</span>
                    <div className="flex-1 h-2 rounded bg-[var(--ts-bg-main)] overflow-hidden flex">
                      <div
                        className="h-full bg-[#4C8DFF]"
                        style={{ width: `${Math.round((ch.chats / maxChannelTotal) * 100)}%` }}
                      />
                      <div
                        className="h-full bg-[#38C77B]"
                        style={{ width: `${Math.round((ch.uploads / maxChannelTotal) * 100)}%` }}
                      />
                    </div>
                    <span className="font-mono-data text-[var(--ts-text-secondary)] w-6 text-right">
                      {ch.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Analytical Results Table Section (Q12 - Q23) */}
        <section className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold text-[var(--ts-text-primary)]">
                Tabel Hasil Analitik Basis Data (Q12 – Q23)
              </h2>
              <p className="text-[11px] text-[var(--ts-text-secondary)]">
                Pilih kueri analitik untuk menampilkan tabel hasil aktual beserta definisi SQL dan ekspor CSV.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowSql((s) => !s)}
                className={`h-8 px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  showSql
                    ? 'bg-[#4C8DFF]/15 border-[#4C8DFF] text-[#68B9FF]'
                    : 'border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/50'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showSql ? 'Hide SQL' : 'Show SQL'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="h-8 px-3 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#38C77B] text-xs font-medium text-[var(--ts-text-primary)] flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#38C77B]" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Query Selector Strip */}
          <div className="px-4 py-2.5 border-b border-[var(--ts-border)] flex flex-wrap gap-1.5 bg-[var(--ts-bg-main)]">
            {queryTables.map((qt) => (
              <button
                key={qt.id}
                type="button"
                onClick={() => setSelectedQueryId(qt.id)}
                className={`h-7 px-2.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  selectedQueryId === qt.id
                    ? 'bg-[#4C8DFF] text-white shadow-sm'
                    : 'bg-[var(--ts-bg-secondary)] border border-[var(--ts-border)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/50'
                }`}
              >
                <span className="font-mono-data mr-1 font-semibold">{qt.code}</span>
                <span>{qt.title.replace(/\s*\(Query.*?\)/, '')}</span>
              </button>
            ))}
          </div>

          {/* Optional SQL Definition */}
          {showSql && (
            <pre className="px-4 py-3 border-b border-[var(--ts-border)] bg-[#14161A] text-[11px] font-mono-data text-[#68B9FF] overflow-x-auto leading-relaxed">
              {activeTable.sql}
            </pre>
          )}

          {/* Active Table Title */}
          <div className="px-4 py-2.5 border-b border-[var(--ts-border)] flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--ts-text-primary)]">
              {activeTable.code} — {activeTable.title}
            </span>
            <span className="font-mono-data text-[11px] text-[var(--ts-text-secondary)]">
              {activeTable.rows.length} rows
            </span>
          </div>

          {/* Active Result Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[var(--ts-bg-sidebar)] text-[11px] text-[var(--ts-text-secondary)]">
                <tr>
                  {activeTable.columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-4 py-2.5 font-medium ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ts-border)]">
                {activeTable.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[var(--ts-hover)]">
                    {activeTable.columns.map((col, cIdx) => {
                      const val = row[col.key] ?? '—';
                      const isReject =
                        String(val).includes('REJECTED') || String(val).includes('WRONG');
                      return (
                        <td
                          key={col.key}
                          className={`px-4 py-2.5 ${
                            col.align === 'right'
                              ? 'text-right font-mono-data'
                              : cIdx === 0
                              ? 'font-medium text-[var(--ts-text-primary)]'
                              : 'text-[var(--ts-text-secondary)]'
                          } ${isReject ? 'text-[#E45B65] font-mono-data font-medium' : ''}`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {activeTable.rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={activeTable.columns.length}
                      className="px-4 py-8 text-center text-[var(--ts-text-secondary)]"
                    >
                      No analytical rows found for this virtual server.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
