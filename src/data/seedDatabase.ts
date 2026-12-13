import {
  ChannelFile,
  ChatMessage,
  ClientSession,
  DatabaseState,
  ServerBookmarkMeta,
} from '../types/teamspeak';

// Exact 15 files for Server 1 (RSI TeamSpeak) matching Report Queries 4.3, 4.10, 4.13, 5.5, 5.8 & DPSI Fig 12
const rsiFiles: ChannelFile[] = [
  { file_id: 1, channel_id: 8, client_id: 12, file_name: 'slide_kuliah_2.pdf', file_size: 3072 * 1024, media_type: 'Attachment', uploaded_at: '2026-09-22 19:45:00' },
  { file_id: 2, channel_id: 8, client_id: 12, file_name: 'materi_kuliah_1.pdf', file_size: 2560 * 1024, media_type: 'Attachment', uploaded_at: '2026-08-24 19:20:00' },
  { file_id: 3, channel_id: 6, client_id: 9, file_name: 'referensi_RSI.pdf', file_size: 1800 * 1024, media_type: 'Attachment', uploaded_at: '2026-08-15 10:30:00' },
  { file_id: 4, channel_id: 2, client_id: 1, file_name: 'dfd_level1.pdf', file_size: 768 * 1024, media_type: 'Attachment', uploaded_at: '2026-09-22 19:30:00' },
  { file_id: 5, channel_id: 6, client_id: 9, file_name: 'ringkasan_normalisasi.pdf', file_size: 512 * 1024, media_type: 'Attachment', uploaded_at: '2026-10-23 15:30:00' },
  { file_id: 6, channel_id: 2, client_id: 1, file_name: 'notulen_rapat.pdf', file_size: 412 * 1024, media_type: 'Attachment', uploaded_at: '2026-09-10 20:15:00' },
  { file_id: 7, channel_id: 5, client_id: 12, file_name: 'jadwal_sprint_oktober.xlsx', file_size: 146 * 1024, media_type: 'Attachment', uploaded_at: '2026-10-12 19:30:00' },
  { file_id: 8, channel_id: 2, client_id: 3, file_name: 'erd_draft_rev2.drawio', file_size: 185 * 1024, media_type: 'Attachment', uploaded_at: '2026-09-18 21:05:00' },
  { file_id: 9, channel_id: 5, client_id: 2, file_name: 'notulensi_mingguan.txt', file_size: 28 * 1024, media_type: 'Attachment', uploaded_at: '2026-10-05 19:40:00' },
  { file_id: 10, channel_id: 7, client_id: 5, file_name: 'turnamen_bracket.png', file_size: 196 * 1024, media_type: 'Attachment', uploaded_at: '2026-10-18 22:00:00' },
  { file_id: 11, channel_id: 1, client_id: 6, file_name: 'panduan_koneksi_ts.txt', file_size: 81.3 * 1024, media_type: 'Attachment', uploaded_at: '2026-08-05 19:10:00' },
  { file_id: 12, channel_id: 2, client_id: 2, file_name: 'icon_diskusi.png', file_size: 8 * 1024, media_type: 'Icon', uploaded_at: '2026-08-10 18:45:00' },
  { file_id: 13, channel_id: 7, client_id: 5, file_name: 'icon_gamenight.png', file_size: 6 * 1024, media_type: 'Icon', uploaded_at: '2026-09-02 20:00:00' },
  { file_id: 14, channel_id: 2, client_id: 3, file_name: 'avatar_citra.jpg', file_size: 24 * 1024, media_type: 'Avatar', uploaded_at: '2026-08-20 19:00:00' },
  { file_id: 15, channel_id: 8, client_id: 7, file_name: 'avatar_gita.jpg', file_size: 20 * 1024, media_type: 'Avatar', uploaded_at: '2026-09-12 18:30:00' },
];

// Exact 32 chat messages for Server 1 matching Query 4.9 and Query 5.5 counts:
// Ruang Diskusi (2): 9, Lobby (1): 7, Belajar Basis Data (6): 5, Kelas Kuliah (8): 4, Rapat Kelompok (5): 4, Game Night (7): 3
const rsiChatMessages: ChatMessage[] = [
  // Lobby (1) - 7 messages
  { message_id: 1, channel_id: 1, client_id: 1, message_text: 'Selamat datang di RSI TeamSpeak! Silakan cek panduan koneksi di File Browser.', sent_at: '2026-08-05 19:12:00' },
  { message_id: 2, channel_id: 1, client_id: 2, message_text: 'Halo semua, mic sudah test dan suara jernih pakai Opus Voice.', sent_at: '2026-08-05 19:15:00' },
  { message_id: 3, channel_id: 1, client_id: 6, message_text: 'Baru join nih, malam ini kita bahas skema SQL di channel mana?', sent_at: '2026-08-18 20:05:00' },
  { message_id: 4, channel_id: 1, client_id: 1, message_text: 'Langsung pindah ke Ruang Diskusi ya Fajar.', sent_at: '2026-08-18 20:06:00' },
  { message_id: 5, channel_id: 1, client_id: 12, message_text: 'Reminder: untuk Kelas Kuliah nanti sore, semua pakai Push-to-Talk.', sent_at: '2026-09-15 16:30:00' },
  { message_id: 6, channel_id: 1, client_id: 9, message_text: 'Siap Kak Lina, tombol PTT sudah saya atur ke Space.', sent_at: '2026-09-15 16:34:00' },
  { message_id: 7, channel_id: 1, client_id: 5, message_text: 'Yang mau santai habis rapat bisa mampir ke Game Night nanti jam 9.', sent_at: '2026-10-20 20:00:00' },

  // Ruang Diskusi (2) - 9 messages
  { message_id: 8, channel_id: 2, client_id: 1, message_text: 'Draft ERD revisi kedua sudah saya review, relasi M:N client_server_group sudah rapi.', sent_at: '2026-09-18 21:10:00' },
  { message_id: 9, channel_id: 2, client_id: 3, message_text: 'Noted Andi, file drawio-nya barusan saya upload ke channel ini.', sent_at: '2026-09-18 21:12:00' },
  { message_id: 10, channel_id: 2, client_id: 2, message_text: 'Untuk DFD Level 1 proses audio capture -> Speex -> Opus sudah lengkap belum?', sent_at: '2026-09-22 19:28:00' },
  { message_id: 11, channel_id: 2, client_id: 1, message_text: 'Sudah Budi, barusan saya upload dfd_level1.pdf buat referensi bareng.', sent_at: '2026-09-22 19:31:00' },
  { message_id: 12, channel_id: 2, client_id: 5, message_text: 'Query analitik Q16 sampai Q23 sudah lulus semua validasi.', sent_at: '2026-10-10 20:15:00' },
  { message_id: 13, channel_id: 2, client_id: 9, message_text: 'Mantap! Jangan lupa cek constraint CHECK pada client_session juga.', sent_at: '2026-10-10 20:18:00' },
  { message_id: 14, channel_id: 2, client_id: 1, message_text: 'Sudah dicek: 0 orphan records di 16 relasi foreign key.', sent_at: '2026-10-31 19:02:00' },
  { message_id: 15, channel_id: 2, client_id: 2, message_text: 'Oke, malam ini kita finalisasi dokumen DPSI rev D.', sent_at: '2026-10-31 19:07:00' },
  { message_id: 16, channel_id: 2, client_id: 1, message_text: 'Setuju, silakan cek tab File Browser untuk dokumen terbaru.', sent_at: '2026-10-31 19:10:00' },

  // Rapat Kelompok (5) - 4 messages (including exact 3 from Query 4.9)
  { message_id: 17, channel_id: 5, client_id: 1, message_text: 'Rapat kelompok dimulai, semua diharapkan hadir.', sent_at: '2026-09-22 19:00:00' },
  { message_id: 18, channel_id: 5, client_id: 4, message_text: 'Mic-ku bermasalah, aku chat saja ya.', sent_at: '2026-09-22 19:20:00' },
  { message_id: 19, channel_id: 5, client_id: 5, message_text: 'Jadwal presentasi minggu depan sudah fix?', sent_at: '2026-09-22 19:30:00' },
  { message_id: 20, channel_id: 5, client_id: 12, message_text: 'Sudah fix Eko, cek jadwal_sprint_oktober.xlsx untuk pembagian slide.', sent_at: '2026-10-12 19:35:00' },

  // Belajar Basis Data (6) - 5 messages
  { message_id: 21, channel_id: 6, client_id: 9, message_text: 'Teman-teman, referensi_RSI.pdf sudah saya upload untuk bahan bacaan 3NF.', sent_at: '2026-08-15 10:35:00' },
  { message_id: 22, channel_id: 6, client_id: 3, message_text: 'Makasih Indah! Bagian BCNF sangat membantu untuk tabel client_permission.', sent_at: '2026-08-15 10:42:00' },
  { message_id: 23, channel_id: 6, client_id: 6, message_text: 'Ada yang bisa jelasin subquery HAVING pada Q14?', sent_at: '2026-10-08 19:45:00' },
  { message_id: 24, channel_id: 6, client_id: 5, message_text: 'Intinya membandingkan SUM(voice_seconds) per client terhadap AVG total semua client.', sent_at: '2026-10-08 19:48:00' },
  { message_id: 25, channel_id: 6, client_id: 3, message_text: 'Ringkasan normalisasi terbaru sudah ada di File Browser ya!', sent_at: '2026-10-31 19:12:00' },

  // Game Night (7) - 3 messages
  { message_id: 26, channel_id: 7, client_id: 5, message_text: 'Siapa yang ready buat scrim jam 21:00?', sent_at: '2026-10-18 20:50:00' },
  { message_id: 27, channel_id: 7, client_id: 2, message_text: 'Aku nyusul 10 menit lagi ya Eko.', sent_at: '2026-10-18 20:52:00' },
  { message_id: 28, channel_id: 7, client_id: 5, message_text: 'Oke ditunggu di Game Night, codec sudah set ke Opus Voice quality 8.', sent_at: '2026-10-31 18:45:00' },

  // Kelas Kuliah (8) - 4 messages (including exact message from Query 4.9)
  { message_id: 29, channel_id: 8, client_id: 12, message_text: 'Materi kuliah minggu pertama sudah tersedia di channel files.', sent_at: '2026-08-24 19:22:00' },
  { message_id: 30, channel_id: 8, client_id: 12, message_text: 'Kuliah dimulai, mohon pakai push-to-talk.', sent_at: '2026-09-22 19:05:00' },
  { message_id: 31, channel_id: 8, client_id: 12, message_text: 'Slide kuliah 2 barusan diunggah, silakan unduh bagi yang belum punya.', sent_at: '2026-09-22 19:46:00' },
  { message_id: 32, channel_id: 8, client_id: 12, message_text: 'Channel moderated (needed_talk_power: 75). Raise hand via chat jika ingin bertanya.', sent_at: '2026-10-31 19:04:00' },
];

// Build exact 79 client_session rows for Server 1 matching Report statistics:
// Aug: 16 (15 SUCCESS, 1 WRONG_PASSWORD #7)
// Sep: 28 (23 SUCCESS, 5 rejected: #21 WRONG_PASSWORD, #30 REJECTED_BAN, #39 REJECTED_FULL, #40 REJECTED_FULL, #41 REJECTED_BAN)
// Oct: 35 (30 SUCCESS, 5 rejected: #50 REJECTED_BAN, #54 WRONG_PASSWORD, #59 REJECTED_BAN, #62 REJECTED_BAN, #64 WRONG_PASSWORD; + #75-79 active)
function buildRsiSessions(): ClientSession[] {
  const sessions: ClientSession[] = [];
  const addMin = (dt: string, mins: number) => {
    const d = new Date(dt.replace(' ', 'T'));
    d.setMinutes(d.getMinutes() + mins);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };

  // Explicit rejected sessions map by session_id
  const rejectedMap: Record<
    number,
    { client_id: number; connect_time: string; result: ClientSession['connection_result']; ip: string }
  > = {
    7: { client_id: 7, connect_time: '2026-08-12 19:25:00', result: 'WRONG_PASSWORD', ip: '182.1.44.19' },
    21: { client_id: 4, connect_time: '2026-09-05 13:55:00', result: 'WRONG_PASSWORD', ip: '110.137.80.12' },
    30: { client_id: 10, connect_time: '2026-09-19 21:00:00', result: 'REJECTED_BAN', ip: '103.47.132.77' },
    39: { client_id: 8, connect_time: '2026-09-22 19:12:00', result: 'REJECTED_FULL', ip: '125.160.19.44' },
    40: { client_id: 7, connect_time: '2026-09-22 19:40:00', result: 'REJECTED_FULL', ip: '182.1.44.19' },
    41: { client_id: 10, connect_time: '2026-09-24 22:15:00', result: 'REJECTED_BAN', ip: '103.47.132.77' },
    50: { client_id: 11, connect_time: '2026-10-06 19:30:00', result: 'REJECTED_BAN', ip: '114.124.201.5' },
    54: { client_id: 8, connect_time: '2026-10-10 20:25:00', result: 'WRONG_PASSWORD', ip: '125.160.19.44' },
    59: { client_id: 11, connect_time: '2026-10-14 21:15:00', result: 'REJECTED_BAN', ip: '114.124.201.5' },
    62: { client_id: 10, connect_time: '2026-10-17 22:00:00', result: 'REJECTED_BAN', ip: '103.47.132.77' },
    64: { client_id: 7, connect_time: '2026-10-19 19:00:00', result: 'WRONG_PASSWORD', ip: '182.1.44.19' },
  };

  // Sept 22 exact success sessions 31..38
  const sept22Success: Record<number, { client_id: number; connect_time: string; dur: number; voice: number }> = {
    31: { client_id: 12, connect_time: '2026-09-22 18:50:00', dur: 110, voice: 2100 },
    32: { client_id: 1, connect_time: '2026-09-22 18:55:00', dur: 105, voice: 1620 },
    33: { client_id: 2, connect_time: '2026-09-22 18:57:00', dur: 95, voice: 960 },
    34: { client_id: 3, connect_time: '2026-09-22 19:00:00', dur: 85, voice: 720 },
    35: { client_id: 4, connect_time: '2026-09-22 19:01:00', dur: 65, voice: 300 },
    36: { client_id: 5, connect_time: '2026-09-22 19:02:00', dur: 120, voice: 2400 },
    37: { client_id: 6, connect_time: '2026-09-22 19:03:00', dur: 80, voice: 660 },
    38: { client_id: 9, connect_time: '2026-09-22 19:04:00', dur: 100, voice: 1140 },
  };

  // Oct 31 open sessions 75..79 (Query 4.5)
  const oct31Open: Record<number, { client_id: number; connect_time: string; voice: number }> = {
    75: { client_id: 5, connect_time: '2026-10-31 18:30:00', voice: 900 },
    76: { client_id: 12, connect_time: '2026-10-31 19:00:00', voice: 1320 },
    77: { client_id: 1, connect_time: '2026-10-31 19:00:00', voice: 840 },
    78: { client_id: 2, connect_time: '2026-10-31 19:05:00', voice: 540 },
    79: { client_id: 3, connect_time: '2026-10-31 19:10:00', voice: 420 },
  };

  const clientIps: Record<number, string> = {
    1: '114.122.10.21',
    2: '36.72.55.8',
    3: '180.244.3.90',
    4: '110.137.80.12',
    5: '114.125.31.6',
    6: '202.67.40.18',
    7: '182.1.44.19',
    8: '125.160.19.44',
    9: '114.120.88.14',
    10: '103.47.132.77',
    11: '114.124.201.5',
    12: '114.4.22.150',
  };

  // Distribute remaining success sessions across Aug (1..16), Sep (17..44), Oct (45..79)
  // Core users counts target: Eko(5):8, Andi(1):8, Budi(2):8, Citra(3):8, Lina(12):6, Fajar(6):5, Indah(9):5, Dewi(4):5, Hadi(8):5, Gita(7):4, Joko(10):3, Kiki(11):3 -> Total = 68 SUCCESS!
  const remainingClientSequence = [
    // Aug: 15 slots (1..6, 8..16)
    1, 2, 5, 3, 12, 6, 9, 4, 8, 1, 2, 5, 3, 7, 10,
    // Sep: 15 slots (17..20, 22..29, 42..44) — Sept 22 already takes 12,1,2,3,4,5,6,9
    11, 5, 1, 2, 3, 6, 8, 9, 4, 7, 10, 11, 12, 5, 1,
    // Oct: 25 slots (45..49, 51..53, 55..58, 60..61, 63, 65..74) — Oct 31 already takes 5,12,1,2,3
    2, 3, 6, 9, 4, 8, 7, 10, 11, 12, 5, 1, 2, 3, 6, 9, 4, 8, 7, 5, 12, 1, 2, 3, 8,
  ];

  let seqIdx = 0;
  for (let id = 1; id <= 79; id++) {
    if (rejectedMap[id]) {
      const r = rejectedMap[id];
      sessions.push({
        session_id: id,
        client_id: r.client_id,
        server_id: 1,
        connect_time: r.connect_time,
        disconnect_time: r.connect_time,
        connection_result: r.result,
        disconnect_reason: null,
        ip_address: r.ip,
        voice_seconds: 0,
      });
      continue;
    }

    if (sept22Success[id]) {
      const s = sept22Success[id];
      sessions.push({
        session_id: id,
        client_id: s.client_id,
        server_id: 1,
        connect_time: s.connect_time,
        disconnect_time: addMin(s.connect_time, s.dur),
        connection_result: 'SUCCESS',
        disconnect_reason: 'DISCONNECT',
        ip_address: clientIps[s.client_id],
        voice_seconds: s.voice,
      });
      continue;
    }

    if (oct31Open[id]) {
      const o = oct31Open[id];
      sessions.push({
        session_id: id,
        client_id: o.client_id,
        server_id: 1,
        connect_time: o.connect_time,
        disconnect_time: null,
        connection_result: 'SUCCESS',
        disconnect_reason: null,
        ip_address: clientIps[o.client_id],
        voice_seconds: o.voice,
      });
      continue;
    }

    const cid = remainingClientSequence[seqIdx++] ?? 1;
    let connectTime = '2026-08-03 19:00:00';
    if (id <= 16) {
      const day = Math.min(30, 1 + id * 2);
      const hour = id % 5 === 0 ? 14 : 19 + (id % 3);
      connectTime = `2026-08-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:10:00`;
    } else if (id <= 44) {
      const offset = id - 16;
      const day = offset <= 13 ? offset + 1 : Math.min(30, offset + 10);
      const hour = offset % 6 === 0 ? 15 : 19 + (offset % 3);
      connectTime = `2026-09-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:20:00`;
    } else {
      const offset = id - 44;
      const day = Math.min(30, 1 + offset);
      const hour = offset % 7 === 0 ? 13 : 19 + (offset % 3);
      connectTime = `2026-10-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:15:00`;
    }

    // Calibrated durations (40m to 190m) and voice_seconds matching Eko(323m), Lina(191m), Andi(166m)
    const durationMins = id === 12 ? 190 : id === 18 ? 40 : 60 + ((id * 17) % 85);
    const voiceSec =
      cid === 5 ? 2580 : cid === 12 ? 1620 : cid === 1 ? 1140 : cid === 2 ? 640 : 420 + ((id * 60) % 600);
    const reason: ClientSession['disconnect_reason'] =
      id % 11 === 0 ? 'TIMEOUT' : id % 19 === 0 ? 'KICKED' : 'DISCONNECT';

    sessions.push({
      session_id: id,
      client_id: cid,
      server_id: 1,
      connect_time: connectTime,
      disconnect_time: addMin(connectTime, durationMins),
      connection_result: 'SUCCESS',
      disconnect_reason: reason,
      ip_address: clientIps[cid],
      voice_seconds: Math.min(voiceSec, durationMins * 60),
    });
  }

  return sessions;
}

export const INITIAL_SERVER_BOOKMARKS: Record<number, ServerBookmarkMeta> = {
  1: {
    server_id: 1,
    address: 'localhost',
    is_favorite: true,
    last_connected_at: '2026-10-31 19:00:00',
    description: 'Primary academic collaboration server (Server Kelompok RSI - DPSI-TS-01).',
  },
  2: {
    server_id: 2,
    address: 'voice.community-hub.id',
    is_favorite: true,
    last_connected_at: '2026-10-29 21:30:00',
    description: 'Competitive & casual gaming squads with dedicated Opus Voice rooms.',
  },
  3: {
    server_id: 3,
    address: 'study.telkom.ac.id',
    is_favorite: false,
    last_connected_at: '2026-10-26 14:15:00',
    description: 'Data Science & Informatics study room for exam prep and thesis review.',
  },
  4: {
    server_id: 4,
    address: '192.168.10.24',
    is_favorite: false,
    last_connected_at: null,
    description: 'Password-protected private squad server (password: teamspeak).',
  },
};

export const INITIAL_DATABASE: DatabaseState = {
  virtual_server: [
    {
      server_id: 1,
      server_name: 'RSI TeamSpeak',
      server_port: 9987,
      max_clients: 8,
      server_password: null,
      created_at: '2026-08-01 08:00:00',
    },
    {
      server_id: 2,
      server_name: 'Gaming Community',
      server_port: 9988,
      max_clients: 32,
      server_password: null,
      created_at: '2026-08-10 10:00:00',
    },
    {
      server_id: 3,
      server_name: 'Study Group',
      server_port: 9989,
      max_clients: 20,
      server_password: null,
      created_at: '2026-09-01 09:00:00',
    },
    {
      server_id: 4,
      server_name: 'Private Server',
      server_port: 9990,
      max_clients: 12,
      server_password: 'teamspeak',
      created_at: '2026-09-15 12:00:00',
    },
  ],

  channel: [
    // Server 1: RSI TeamSpeak (8 channels from Query 4.8)
    {
      channel_id: 1,
      server_id: 1,
      parent_channel_id: null,
      channel_name: 'Lobby',
      channel_topic: 'Main entrance & announcements for Server Kelompok RSI',
      codec: 4,
      codec_quality: 7,
      max_clients: 20,
      needed_talk_power: 0,
      created_at: '2026-08-01 08:01:00',
    },
    {
      channel_id: 2,
      server_id: 1,
      parent_channel_id: null,
      channel_name: 'Ruang Diskusi',
      channel_topic: 'Diskusi tugas RSI, arsitektur DPSI & kolaborasi tim',
      codec: 4,
      codec_quality: 7,
      max_clients: 20,
      needed_talk_power: 0,
      created_at: '2026-08-01 08:02:00',
    },
    {
      channel_id: 5,
      server_id: 1,
      parent_channel_id: 2,
      channel_name: 'Rapat Kelompok',
      channel_topic: 'Rapat koordinasi mingguan (Moderated: Talk Power 50)',
      codec: 4,
      codec_quality: 8,
      max_clients: 12,
      needed_talk_power: 50,
      created_at: '2026-08-01 08:03:00',
    },
    {
      channel_id: 6,
      server_id: 1,
      parent_channel_id: 2,
      channel_name: 'Belajar Basis Data',
      channel_topic: 'Diskusi SQL, ERD, relasi & normalisasi db_teamspeak_voip',
      codec: 4,
      codec_quality: 7,
      max_clients: 15,
      needed_talk_power: 0,
      created_at: '2026-08-01 08:04:00',
    },
    {
      channel_id: 3,
      server_id: 1,
      parent_channel_id: null,
      channel_name: 'Ruang Musik',
      channel_topic: 'High-bitrate audio listening room (Opus Music)',
      codec: 5,
      codec_quality: 10,
      max_clients: 20,
      needed_talk_power: 0,
      created_at: '2026-08-01 08:05:00',
    },
    {
      channel_id: 4,
      server_id: 1,
      parent_channel_id: null,
      channel_name: 'AFK',
      channel_topic: 'Away From Keyboard — Idle Lounge',
      codec: 4,
      codec_quality: 4,
      max_clients: 20,
      needed_talk_power: 0,
      created_at: '2026-08-01 08:06:00',
    },
    {
      channel_id: 7,
      server_id: 1,
      parent_channel_id: null,
      channel_name: 'Game Night',
      channel_topic: 'Casual voice lounge & evening gaming sessions',
      codec: 4,
      codec_quality: 8,
      max_clients: 10,
      needed_talk_power: 0,
      created_at: '2026-08-01 08:07:00',
    },
    {
      channel_id: 8,
      server_id: 1,
      parent_channel_id: null,
      channel_name: 'Kelas Kuliah',
      channel_topic: 'Sesi perkuliahan & presentasi (Moderated: Talk Power 75)',
      codec: 4,
      codec_quality: 9,
      max_clients: 20,
      needed_talk_power: 75,
      created_at: '2026-08-01 08:08:00',
    },

    // Server 2: Gaming Community
    {
      channel_id: 101,
      server_id: 2,
      parent_channel_id: null,
      channel_name: 'Welcome Lounge',
      channel_topic: 'Check server rules & find a squad',
      codec: 4,
      codec_quality: 7,
      max_clients: 32,
      needed_talk_power: 0,
      created_at: '2026-08-10 10:01:00',
    },
    {
      channel_id: 102,
      server_id: 2,
      parent_channel_id: null,
      channel_name: 'Competitive Tactical',
      channel_topic: 'Low-latency comms for ranked matches',
      codec: 4,
      codec_quality: 9,
      max_clients: 10,
      needed_talk_power: 0,
      created_at: '2026-08-10 10:02:00',
    },
    {
      channel_id: 103,
      server_id: 2,
      parent_channel_id: 102,
      channel_name: 'Squad Alpha',
      channel_topic: '5-stack voice comms',
      codec: 4,
      codec_quality: 9,
      max_clients: 5,
      needed_talk_power: 0,
      created_at: '2026-08-10 10:03:00',
    },
    {
      channel_id: 104,
      server_id: 2,
      parent_channel_id: null,
      channel_name: 'Chill & Music',
      channel_topic: 'Opus Music high fidelity stream',
      codec: 5,
      codec_quality: 10,
      max_clients: 20,
      needed_talk_power: 0,
      created_at: '2026-08-10 10:04:00',
    },

    // Server 3: Study Group
    {
      channel_id: 201,
      server_id: 3,
      parent_channel_id: null,
      channel_name: 'Study Hall',
      channel_topic: 'Quiet co-working & Pomodoro focus',
      codec: 4,
      codec_quality: 6,
      max_clients: 20,
      needed_talk_power: 0,
      created_at: '2026-09-01 09:01:00',
    },
    {
      channel_id: 202,
      server_id: 3,
      parent_channel_id: null,
      channel_name: 'Database Lab',
      channel_topic: 'SQL review and query optimization',
      codec: 4,
      codec_quality: 8,
      max_clients: 12,
      needed_talk_power: 0,
      created_at: '2026-09-01 09:02:00',
    },
    {
      channel_id: 203,
      server_id: 3,
      parent_channel_id: null,
      channel_name: 'Seminar Room',
      channel_topic: 'Moderated Q&A presentation room',
      codec: 4,
      codec_quality: 8,
      max_clients: 20,
      needed_talk_power: 50,
      created_at: '2026-09-01 09:03:00',
    },

    // Server 4: Private Server
    {
      channel_id: 301,
      server_id: 4,
      parent_channel_id: null,
      channel_name: 'Private Lobby',
      channel_topic: 'Encrypted invite-only voice room',
      codec: 4,
      codec_quality: 9,
      max_clients: 12,
      needed_talk_power: 0,
      created_at: '2026-09-15 12:01:00',
    },
    {
      channel_id: 302,
      server_id: 4,
      parent_channel_id: null,
      channel_name: 'Briefing Room',
      channel_topic: 'Core team strategy & file exchange',
      codec: 4,
      codec_quality: 10,
      max_clients: 8,
      needed_talk_power: 50,
      created_at: '2026-09-15 12:02:00',
    },
  ],

  // 6 groups for Server 1 + basic groups for Servers 2,3,4
  server_group: [
    { group_id: 1, server_id: 1, group_name: 'Server Admin', group_type: 'SERVER' },
    { group_id: 2, server_id: 1, group_name: 'Moderator', group_type: 'SERVER' },
    { group_id: 3, server_id: 1, group_name: 'Normal', group_type: 'SERVER' },
    { group_id: 4, server_id: 1, group_name: 'Guest', group_type: 'SERVER' },
    { group_id: 5, server_id: 1, group_name: 'Channel Admin', group_type: 'CHANNEL' },
    { group_id: 6, server_id: 1, group_name: 'Operator', group_type: 'CHANNEL' },

    // Server 2 groups
    { group_id: 11, server_id: 2, group_name: 'Server Admin', group_type: 'SERVER' },
    { group_id: 12, server_id: 2, group_name: 'Normal', group_type: 'SERVER' },
    { group_id: 13, server_id: 2, group_name: 'Guest', group_type: 'SERVER' },

    // Server 3 groups
    { group_id: 21, server_id: 3, group_name: 'Server Admin', group_type: 'SERVER' },
    { group_id: 22, server_id: 3, group_name: 'Normal', group_type: 'SERVER' },

    // Server 4 groups
    { group_id: 31, server_id: 4, group_name: 'Server Admin', group_type: 'SERVER' },
    { group_id: 32, server_id: 4, group_name: 'Normal', group_type: 'SERVER' },
  ],

  // 30 group_permission rows for Server 1 (5 per group x 6 groups) + perms for other servers
  group_permission: [
    // Server Admin (group 1)
    { permission_id: 1, group_id: 1, perm_name: 'i_client_talk_power', perm_value: 100 },
    { permission_id: 2, group_id: 1, perm_name: 'i_channel_join_power', perm_value: 100 },
    { permission_id: 3, group_id: 1, perm_name: 'i_channel_create_power', perm_value: 100 },
    { permission_id: 4, group_id: 1, perm_name: 'i_permission_modify_power', perm_value: 100 },
    { permission_id: 5, group_id: 1, perm_name: 'i_group_modify_power', perm_value: 100 },
    { permission_id: 6, group_id: 1, perm_name: 'i_client_kick_from_server_power', perm_value: 100 },
    { permission_id: 7, group_id: 1, perm_name: 'i_client_ban_power', perm_value: 100 },
    { permission_id: 8, group_id: 1, perm_name: 'b_channel_create_permanent', perm_value: 1 },
    { permission_id: 9, group_id: 1, perm_name: 'b_channel_create_child', perm_value: 1 },
    { permission_id: 10, group_id: 1, perm_name: 'b_ft_upload_files', perm_value: 1 },
    { permission_id: 11, group_id: 1, perm_name: 'b_ft_delete_files', perm_value: 1 },
    { permission_id: 12, group_id: 1, perm_name: 'b_client_mute_others', perm_value: 1 },

    // Moderator (group 2)
    { permission_id: 13, group_id: 2, perm_name: 'i_client_talk_power', perm_value: 75 },
    { permission_id: 14, group_id: 2, perm_name: 'i_channel_join_power', perm_value: 75 },
    { permission_id: 15, group_id: 2, perm_name: 'i_channel_create_power', perm_value: 75 },
    { permission_id: 16, group_id: 2, perm_name: 'i_permission_modify_power', perm_value: 60 },
    { permission_id: 17, group_id: 2, perm_name: 'i_client_kick_from_server_power', perm_value: 75 },
    { permission_id: 18, group_id: 2, perm_name: 'b_channel_create_child', perm_value: 1 },
    { permission_id: 19, group_id: 2, perm_name: 'b_ft_upload_files', perm_value: 1 },
    { permission_id: 20, group_id: 2, perm_name: 'b_client_mute_others', perm_value: 1 },

    // Normal (group 3)
    { permission_id: 21, group_id: 3, perm_name: 'i_client_talk_power', perm_value: 50 },
    { permission_id: 22, group_id: 3, perm_name: 'i_channel_join_power', perm_value: 50 },
    { permission_id: 23, group_id: 3, perm_name: 'b_ft_upload_files', perm_value: 1 },

    // Guest (group 4)
    { permission_id: 24, group_id: 4, perm_name: 'i_client_talk_power', perm_value: 25 },
    { permission_id: 25, group_id: 4, perm_name: 'i_channel_join_power', perm_value: 25 },
    { permission_id: 26, group_id: 4, perm_name: 'b_ft_upload_files', perm_value: 0 },

    // Channel Admin (group 5)
    { permission_id: 27, group_id: 5, perm_name: 'i_client_talk_power', perm_value: 80 },
    { permission_id: 28, group_id: 5, perm_name: 'b_channel_create_child', perm_value: 1 },

    // Operator (group 6) — gives Budi talk_power 60!
    { permission_id: 29, group_id: 6, perm_name: 'i_client_talk_power', perm_value: 60 },
    { permission_id: 30, group_id: 6, perm_name: 'b_ft_upload_files', perm_value: 1 },

    // Other servers' permissions
    { permission_id: 31, group_id: 11, perm_name: 'i_client_talk_power', perm_value: 100 },
    { permission_id: 32, group_id: 11, perm_name: 'i_permission_modify_power', perm_value: 100 },
    { permission_id: 33, group_id: 11, perm_name: 'b_channel_create_permanent', perm_value: 1 },
    { permission_id: 34, group_id: 11, perm_name: 'b_ft_upload_files', perm_value: 1 },
    { permission_id: 35, group_id: 12, perm_name: 'i_client_talk_power', perm_value: 50 },
    { permission_id: 36, group_id: 12, perm_name: 'b_ft_upload_files', perm_value: 1 },
    { permission_id: 37, group_id: 21, perm_name: 'i_client_talk_power', perm_value: 100 },
    { permission_id: 38, group_id: 21, perm_name: 'i_permission_modify_power', perm_value: 100 },
    { permission_id: 39, group_id: 21, perm_name: 'b_channel_create_permanent', perm_value: 1 },
    { permission_id: 40, group_id: 21, perm_name: 'b_ft_upload_files', perm_value: 1 },
    { permission_id: 41, group_id: 31, perm_name: 'i_client_talk_power', perm_value: 100 },
    { permission_id: 42, group_id: 31, perm_name: 'b_ft_upload_files', perm_value: 1 },
  ],

  // Exact 3 ban rules for Server 1
  ban_rule: [
    {
      ban_id: 1,
      server_id: 1,
      client_unique_id: 'uid_rsi_joko_010',
      ip_address: '103.47.132.77',
      reason: 'Flooding voice packets & disrupting class session',
      banned_at: '2026-09-18 20:45:00',
    },
    {
      ban_id: 2,
      server_id: 1,
      client_unique_id: 'uid_rsi_kiki_011',
      ip_address: '114.124.201.5',
      reason: 'Repeatedly bypassing moderated channel rules',
      banned_at: '2026-10-05 21:10:00',
    },
    {
      ban_id: 3,
      server_id: 1,
      client_unique_id: null,
      ip_address: '198.51.100.77',
      reason: 'Automated ServerQuery port scan blocked',
      banned_at: '2026-10-12 03:18:00',
    },
  ],

  // 12 clients on Server 1 + clients on Servers 2,3,4
  client: [
    {
      client_id: 1,
      server_id: 1,
      channel_id: 2,
      client_unique_id: 'uid_rsi_andi_001',
      nickname: 'Andi',
      ip_address: '114.122.10.21',
      session_token: 'ts_tok_andi_8841a',
      status: 'ACTIVE',
      registered_at: '2026-08-01 09:00:00',
    },
    {
      client_id: 2,
      server_id: 1,
      channel_id: 2,
      client_unique_id: 'uid_rsi_budi_002',
      nickname: 'Budi',
      ip_address: '36.72.55.8',
      session_token: 'ts_tok_budi_9921b',
      status: 'ACTIVE',
      registered_at: '2026-08-01 09:15:00',
    },
    {
      client_id: 3,
      server_id: 1,
      channel_id: 6,
      client_unique_id: 'uid_rsi_citra_003',
      nickname: 'Citra',
      ip_address: '180.244.3.90',
      session_token: 'ts_tok_citra_7102c',
      status: 'ACTIVE',
      registered_at: '2026-08-02 14:20:00',
    },
    {
      client_id: 4,
      server_id: 1,
      channel_id: null,
      client_unique_id: 'uid_rsi_dewi_004',
      nickname: 'Dewi',
      ip_address: '110.137.80.12',
      session_token: null,
      status: 'OFFLINE',
      registered_at: '2026-08-02 18:10:00',
    },
    {
      client_id: 5,
      server_id: 1,
      channel_id: 7,
      client_unique_id: 'uid_rsi_eko_005',
      nickname: 'Eko',
      ip_address: '114.125.31.6',
      session_token: 'ts_tok_eko_5401e',
      status: 'ACTIVE',
      registered_at: '2026-08-03 11:00:00',
    },
    {
      client_id: 6,
      server_id: 1,
      channel_id: null,
      client_unique_id: 'uid_rsi_fajar_006',
      nickname: 'Fajar',
      ip_address: '202.67.40.18',
      session_token: null,
      status: 'OFFLINE',
      registered_at: '2026-08-04 16:40:00',
    },
    {
      client_id: 7,
      server_id: 1,
      channel_id: null,
      client_unique_id: 'uid_rsi_gita_007',
      nickname: 'Gita',
      ip_address: '182.1.44.19',
      session_token: null,
      status: 'OFFLINE',
      registered_at: '2026-08-05 19:00:00',
    },
    {
      client_id: 8,
      server_id: 1,
      channel_id: null,
      client_unique_id: 'uid_rsi_hadi_008',
      nickname: 'Hadi',
      ip_address: '125.160.19.44',
      session_token: null,
      status: 'OFFLINE',
      registered_at: '2026-08-06 15:10:00',
    },
    {
      client_id: 9,
      server_id: 1,
      channel_id: null,
      client_unique_id: 'uid_rsi_indah_009',
      nickname: 'Indah',
      ip_address: '114.120.88.14',
      session_token: null,
      status: 'OFFLINE',
      registered_at: '2026-08-07 10:25:00',
    },
    {
      client_id: 10,
      server_id: 1,
      channel_id: null,
      client_unique_id: 'uid_rsi_joko_010',
      nickname: 'Joko',
      ip_address: '103.47.132.77',
      session_token: null,
      status: 'OFFLINE',
      registered_at: '2026-08-09 20:00:00',
    },
    {
      client_id: 11,
      server_id: 1,
      channel_id: null,
      client_unique_id: 'uid_rsi_kiki_011',
      nickname: 'Kiki',
      ip_address: '114.124.201.5',
      session_token: null,
      status: 'OFFLINE',
      registered_at: '2026-08-11 21:30:00',
    },
    {
      client_id: 12,
      server_id: 1,
      channel_id: 8,
      client_unique_id: 'uid_rsi_lina_012',
      nickname: 'Lina',
      ip_address: '114.4.22.150',
      session_token: 'ts_tok_lina_3391l',
      status: 'ACTIVE',
      registered_at: '2026-08-01 09:05:00',
    },

    // Server 2 online peers
    {
      client_id: 101,
      server_id: 2,
      channel_id: 103,
      client_unique_id: 'uid_gam_reza_101',
      nickname: 'Reza',
      ip_address: '118.96.14.2',
      session_token: 'ts_tok_reza',
      status: 'ACTIVE',
      registered_at: '2026-08-12 19:00:00',
    },
    {
      client_id: 102,
      server_id: 2,
      channel_id: 103,
      client_unique_id: 'uid_gam_nadia_102',
      nickname: 'Nadia',
      ip_address: '118.96.18.9',
      session_token: 'ts_tok_nadia',
      status: 'ACTIVE',
      registered_at: '2026-08-13 20:00:00',
    },
    {
      client_id: 103,
      server_id: 2,
      channel_id: 104,
      client_unique_id: 'uid_gam_dimas_103',
      nickname: 'Dimas',
      ip_address: '36.88.12.70',
      session_token: 'ts_tok_dimas',
      status: 'ACTIVE',
      registered_at: '2026-08-15 21:00:00',
    },

    // Server 3 online peers
    {
      client_id: 201,
      server_id: 3,
      channel_id: 202,
      client_unique_id: 'uid_std_virgie_201',
      nickname: 'Virgie',
      ip_address: '103.23.14.8',
      session_token: 'ts_tok_virgie',
      status: 'ACTIVE',
      registered_at: '2026-09-02 09:00:00',
    },
    {
      client_id: 202,
      server_id: 3,
      channel_id: 202,
      client_unique_id: 'uid_std_raisa_202',
      nickname: 'Raisa',
      ip_address: '103.23.14.12',
      session_token: 'ts_tok_raisa',
      status: 'ACTIVE',
      registered_at: '2026-09-02 09:15:00',
    },
  ],

  // Exact 15 client_server_group rows for Server 1 from Query 4.7
  client_server_group: [
    { client_id: 1, group_id: 1 }, // Andi -> Server Admin
    { client_id: 1, group_id: 5 }, // Andi -> Channel Admin
    { client_id: 2, group_id: 3 }, // Budi -> Normal
    { client_id: 2, group_id: 6 }, // Budi -> Operator
    { client_id: 3, group_id: 3 }, // Citra -> Normal
    { client_id: 4, group_id: 3 }, // Dewi -> Normal
    { client_id: 5, group_id: 3 }, // Eko -> Normal
    { client_id: 6, group_id: 3 }, // Fajar -> Normal
    { client_id: 7, group_id: 4 }, // Gita -> Guest
    { client_id: 8, group_id: 4 }, // Hadi -> Guest
    { client_id: 9, group_id: 3 }, // Indah -> Normal
    { client_id: 10, group_id: 4 }, // Joko -> Guest
    { client_id: 11, group_id: 4 }, // Kiki -> Guest
    { client_id: 12, group_id: 2 }, // Lina -> Moderator
    { client_id: 12, group_id: 6 }, // Lina -> Operator

    // Other servers
    { client_id: 101, group_id: 11 },
    { client_id: 102, group_id: 12 },
    { client_id: 103, group_id: 12 },
    { client_id: 201, group_id: 21 },
    { client_id: 202, group_id: 22 },
  ],

  // Exact 4 client_permission overrides for Server 1 (ensuring Hadi has talk_power 50 per Query 4.11!)
  client_permission: [
    { client_id: 8, perm_name: 'i_client_talk_power', perm_value: 50 },
    { client_id: 5, perm_name: 'b_ft_upload_files', perm_value: 1 },
    { client_id: 2, perm_name: 'b_channel_create_child', perm_value: 1 },
    { client_id: 12, perm_name: 'i_channel_create_power', perm_value: 80 },
  ],

  channel_file: [
    ...rsiFiles,
    {
      file_id: 101,
      channel_id: 103,
      client_id: 101,
      file_name: 'strat_playbook_v3.pdf',
      file_size: 920 * 1024,
      media_type: 'Attachment',
      uploaded_at: '2026-10-28 21:00:00',
    },
    {
      file_id: 201,
      channel_id: 202,
      client_id: 201,
      file_name: 'lab_sql_cheatsheet.pdf',
      file_size: 640 * 1024,
      media_type: 'Attachment',
      uploaded_at: '2026-10-25 14:10:00',
    },
  ],

  client_session: buildRsiSessions(),

  chat_message: [
    ...rsiChatMessages,
    {
      message_id: 101,
      channel_id: 103,
      client_id: 101,
      message_text: 'Warm-up match starts in 5 minutes, check mic levels.',
      sent_at: '2026-10-31 18:40:00',
    },
    {
      message_id: 201,
      channel_id: 202,
      client_id: 201,
      message_text: 'Working through query optimization exercises in Database Lab.',
      sent_at: '2026-10-31 18:55:00',
    },
  ],
};
