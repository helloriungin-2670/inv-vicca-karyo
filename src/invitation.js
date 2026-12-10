import surfaces from './assets/surfaces.webp'
import cutouts from './assets/cutouts.webp'
import bgmAudio from './assets/bgm.mp3'
import atlas from './atlas.json'

export const music = {
  src: bgmAudio,
  title: 'Vicca dan KBU — Walimatul ‘Ursy Wedding Music',
}

const standing = (id, src, crop, width, depth, x = 0, mirrored = false, sway, glow) => ({
  id,
  src,
  crop,
  width,
  height: (width * crop[3]) / crop[2],
  depth,
  x,
  mirrored,
  sway,
  glow,
})

const textAnim = { type: 'clarify', dur: 1850, intensity: 0.5 }

// Optional: paste your deployed Google Apps Script Web App URL here to sync RSVPs to Google Sheets.
export const rsvpEndpoint = 'https://script.google.com/macros/s/AKfycbwUsJoS1_YtYfuylNCFDS_P1EKV2qrs7Q7hOBJskajkb9Kw9nKcSySuupzi2eUlo_6ZjQ/exec'

export const content = {
  envelope: {
    brand: 'riungin.id',
    initials: 'Vicca & KBU',
    subtitle: 'Walimatul ‘Ursy',
    guestPrefix: 'Kepada Yth.',
    defaultGuest: 'Tamu Undangan',
    date: '21.12.26',
    openLabel: 'Buka undangan',
    closeLabel: 'Tutup undangan',
  },
  heading: {
    title: 'Walimatul ‘Ursy',
    brideName: 'dr. Vicca Yulia Insany, M.K.M.',
    brideParents: 'Putri pertama Bapak Umar Mulyadi Arief\n& Ibu Lilik Saadah',
    conjunction: '&',
    groomName: 'Karyo Budi Utomo, S.Kom., M.Eng.',
    groomParents: 'Putra keenam Bapak Kuslan (Alm.)\n& Ibu Julaini (Alm.)',
  },
  nameplate: {
    event: 'Walimatul ‘Ursy',
    dateTime: 'Senin, 21 Desember 2026 · Pkl. 11.30 – 14.00',
    venueName: 'Lotus Garden Cafe & Steak',
    venueMapUrl:
      'https://www.google.com/maps/search/?api=1&query=Lotus+Garden+Cafe+%26+Steak+Jl.+A.+Wahab+Syahranie+No.+01+Samarinda',
    venueAddress: 'Jl. A. Wahab Syahranie No. 01, Samarinda',
    note: 'Merupakan suatu kehormatan bagi kami apabila\nBapak/Ibu/Saudara/i berkenan hadir & memberi doa restu.',
    signoff: 'Wassalamu’alaikum Wr. Wb. · Vicca dan KBU',
  },
  rsvp: {
    triggerLabel: 'Konfirmasi Kehadiran',
    question: 'Apakah Anda akan hadir?',
    yesLabel: 'Hadir',
    noLabel: 'Tidak Hadir',
    nameLabel: 'Nama Anda',
    namePlaceholder: 'Tulis nama Anda...',
    paxLabel: 'Jumlah Tamu yang Hadir',
    paxOptions: ['1', '2', '3', '4+'],
    noteText: 'Kehadiran dan doa restu Bapak/Ibu/Saudara/i merupakan kebahagiaan tersendiri bagi kami.',
    submitLabel: 'Submit Konfirmasi',
    confirmedTitle: 'Anda sudah konfirmasi',
    changeLabel: 'Ubah',
  },
}

export const design = {
  id: 'inv-vicca-karyo',
  textAnim,
  cover: {
    upperAccent: { art: cutouts, crop: atlas.flowers },
    art: surfaces,
    crop: atlas.backdrop,
    grain: surfaces,
    grainCrop: atlas.grain,
    seal: cutouts,
    sealCrop: atlas.seal,
    sealY: 57.5,
    color: '#547194',
    foil: '#f6ecda',
    initialsY: 34.5,
    subtitleY: 43.2,
    guestY: 79,
    dateY: 91.5,
    upperShape: 'polygon(0 0, 100% 0, 100% 24%, 54% 66.0%, 52% 67.1%, 50% 67.5%, 48% 67.1%, 46% 66.0%, 0 24%)',
    lowerShape: 'polygon(0 87%, 50% 42%, 100% 87%, 100% 100%, 0 100%)',
    lowerEdgeShape: 'polygon(0 87%, 50% 42%, 100% 87%, 100% 87.3%, 50% 42.3%, 0 87.3%)',
  },
  backdrop: {
    art: surfaces,
    crop: atlas.backdrop,
    oval: { art: cutouts, crop: atlas.oval },
    titleInk: '#362340',
    nameInk: '#2f1e38',
    parentInk: '#493554',
    accentInk: '#5c416b',
  },
  floor: {
    art: surfaces,
    crop: atlas.floor,
  },
  layers: [
    // Classic heirloom pop-up composition (like Olive-Plum & Pearl):
    // Sculpted porcelain wedding ring pedestal as focal point, flanked by matching porcelain floral urns.
    standing('harmony-ring-pedestal', cutouts, atlas.main, 266, 128, 0),
    standing('harmony-floral-urn', cutouts, atlas.flowers, 96, 215, -134, false, 1.1),
    standing('harmony-floral-urn', cutouts, atlas.flowers, 96, 215, 134, true, 1.1),
  ],
  nameplate: {
    art: cutouts,
    crop: atlas.plate,
    width: 298,
    height: 184,
    fields: [
      { key: 'event', y: 23.5, size: 0.064, ink: '#344966', font: 'display-name' },
      { key: 'dateTime', y: 35.5, size: 0.032, ink: '#4c5f7a', font: 'serif', tracking: '.01em' },
      { key: 'venueName', kind: 'location', mapKey: 'venueMapUrl', y: 44.5, size: 0.0285, ink: '#3b2c44', font: 'caps', tracking: '.035em' },
      { key: 'venueAddress', y: 53, size: 0.0255, ink: '#5a4d63', font: 'serif', tracking: '.015em' },
      { key: 'note', y: 62.5, size: 0.028, ink: '#493c52', font: 'note' },
      { key: 'signoff', y: 80.5, size: 0.029, ink: '#354b69', font: 'signoff' },
    ],
  },
}
