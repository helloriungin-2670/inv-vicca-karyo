/**
 * GOOGLE APPS SCRIPT DATABASE (GENERAL / REUSABLE) - UNDANGAN DIGITAL
 * ------------------------------------------------------------------
 * Struktur Sheet "Daftar Tamu" yang ringkas & fleksibel (5 kolom):
 *   1. Nama               (Nama tamu undangan)
 *   2. Link               (Link undangan personal ?to=Nama&uid=Kode)
 *   3. Kehadiran          (Hadir / Tidak Hadir)
 *   4. Notes              (General: hasil tebakan Boy/Girl, jumlah Pax, catatan, dll)
 *   5. Waktu Konfirmasi   (Timestamp saat tamu mengirim konfirmasi)
 *
 * Fitur:
 * - Reusable untuk berbagai jenis undangan (Gender Reveal, Wedding, Birthday, dll).
 * - Generate Link bekerja di tab aktif maupun tab "Daftar Tamu", tanpa kolom UID terpisah.
 * - Kode unik `uid` disisipkan langsung di dalam URL pada kolom "Link" sehingga tetap
 *   mendukung pencocokan tepat & cek status lintas perangkat tanpa menambah kolom baru.
 */

// Ganti dengan URL website undangan setelah deploy (tanpa garis miring di akhir)
const BASE_URL_UNDANGAN = "https://inv-vicca-karyo.vercel.app";

const SHEET_NAME = "Daftar Tamu";

const DEFAULT_HEADERS = [
  "Nama",
  "Link",
  "Kehadiran",
  "Notes",
  "Waktu Konfirmasi"
];

/**
 * Generator kode unik pendek untuk parameter &uid= di link undangan
 */
function generateRandomUID(length) {
  length = length || 8;
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";
  const numbers = "23456789";
  const allChars = letters + numbers;

  let result = "";
  result += letters.charAt(Math.floor(Math.random() * letters.length));
  result += numbers.charAt(Math.floor(Math.random() * numbers.length));

  for (let i = 2; i < length; i++) {
    result += allChars.charAt(Math.floor(Math.random() * allChars.length));
  }

  return result.split("").sort(function () { return 0.5 - Math.random(); }).join("");
}

/**
 * Ambil UID yang sudah ada dari URL link (jika sebelumnya sudah pernah di-generate)
 */
function extractUidFromLink(url) {
  const match = String(url || "").match(/[?&]uid=([^&#]+)/i);
  return match ? decodeURIComponent(match[1]).trim() : "";
}

/**
 * Menu otomatis saat Spreadsheet dibuka
 */
function onOpen() {
  try {
    const ui = SpreadsheetApp.getUi();
    if (ui) {
      ui.createMenu("💌 Undangan & RSVP")
        .addItem("🛠️ 1. Siapkan / Rapikan Header Sheet", "setupSheet")
        .addItem("✨ 2. Generate Link Undangan", "generateUIDAndLinks")
        .addToUi();
    }
  } catch (e) {}
}

/**
 * Mengambil sheet target untuk Web App (doGet/doPost) maupun Menu UI
 */
function getTargetSheet(preferActiveForUi) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (preferActiveForUi) {
    const active = ss.getActiveSheet();
    if (active) return active;
  }
  const named = ss.getSheetByName(SHEET_NAME);
  if (named) return named;
  const sheets = ss.getSheets();
  return sheets.length > 0 ? sheets[0] : ss.insertSheet(SHEET_NAME);
}

/**
 * Cek apakah baris 1 terlihat seperti baris header
 */
function looksLikeHeaderRow(rowValues) {
  const joined = rowValues
    .map(function (v) { return String(v || "").trim().toLowerCase(); })
    .join(" | ");
  return /\b(nama|name|tamu|guest|link|url|kehadiran|hadir|status|notes|catatan|waktu|time)\b/.test(joined);
}

/**
 * Terapkan styling header 5 kolom
 */
function styleHeaderRow(sheet, colCount) {
  sheet.getRange(1, 1, 1, colCount)
    .setFontWeight("bold")
    .setBackground("#6c4f3b")
    .setFontColor("#faf5ec");
  sheet.setFrozenRows(1);
}

/**
 * Menyiapkan header 5 kolom pada sheet aktif (tidak meninggalkan data lama di sheet lain)
 */
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getTargetSheet(true);

  if (sheet.getName() !== SHEET_NAME && !ss.getSheetByName(SHEET_NAME)) {
    try {
      sheet.setName(SHEET_NAME);
    } catch (e) {}
  }

  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), DEFAULT_HEADERS.length);

  if (lastRow === 0) {
    sheet.getRange(1, 1, 1, DEFAULT_HEADERS.length).setValues([DEFAULT_HEADERS]);
  } else {
    const row1 = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    if (!looksLikeHeaderRow(row1)) {
      sheet.insertRowBefore(1);
      sheet.getRange(1, 1, 1, DEFAULT_HEADERS.length).setValues([DEFAULT_HEADERS]);
    } else {
      const existing = row1.map(function (h) { return String(h || "").trim().toLowerCase(); });
      for (let i = 0; i < DEFAULT_HEADERS.length; i++) {
        const headerName = DEFAULT_HEADERS[i];
        const target = headerName.toLowerCase();
        const found = existing.some(function (h) {
          if (target === "nama") return h.includes("nama") || h === "name" || h.includes("tamu");
          if (target === "link") return h.includes("link") || h.includes("url");
          if (target === "kehadiran") return h.includes("hadir") || h.includes("kehadiran") || h.includes("status");
          if (target === "notes") return h.includes("note") || h.includes("catatan") || h.includes("tebakan") || h.includes("pax");
          if (target.includes("waktu")) return h.includes("waktu") || h.includes("time") || h.includes("tanggal");
          return false;
        });
        if (!found) {
          const emptyIdx = existing.indexOf("");
          const colToWrite = emptyIdx !== -1 ? emptyIdx + 1 : sheet.getLastColumn() + 1;
          sheet.getRange(1, colToWrite).setValue(headerName);
          if (emptyIdx !== -1) existing[emptyIdx] = target;
          else existing.push(target);
        }
      }
    }
  }

  styleHeaderRow(sheet, Math.max(sheet.getLastColumn(), DEFAULT_HEADERS.length));

  try {
    const ui = SpreadsheetApp.getUi();
    if (ui) ui.alert("Header Sheet '" + sheet.getName() + "' siap digunakan (Nama, Link, Kehadiran, Notes, Waktu Konfirmasi)!");
  } catch (e) {}
}

/**
 * Deteksi letak kolom secara dinamis dari baris ke-1 (tanpa tabrakan indeks)
 */
function getColumnMapping(sheet) {
  const rawLastCol = sheet.getLastColumn();
  const scanCols = Math.max(rawLastCol, DEFAULT_HEADERS.length);
  const headerRow = sheet.getLastRow() >= 1
    ? sheet.getRange(1, 1, 1, scanCols).getValues()[0]
    : [];

  let colName = -1;
  let colLink = -1;
  let colStatus = -1;
  let colNotes = -1;
  let colTime = -1;
  let colUid = -1;

  for (let c = 0; c < headerRow.length; c++) {
    const title = String(headerRow[c] || "").toLowerCase().trim();
    if (!title) continue;
    if (colUid === -1 && title === "uid") {
      colUid = c + 1;
    } else if (colName === -1 && (title.includes("nama") || title === "name" || title.includes("tamu") || title.includes("guest"))) {
      colName = c + 1;
    } else if (colLink === -1 && (title.includes("link") || title.includes("url") || title.includes("tautan"))) {
      colLink = c + 1;
    } else if (colStatus === -1 && (title.includes("hadir") || title.includes("kehadiran") || title.includes("status") || title.includes("rsvp"))) {
      colStatus = c + 1;
    } else if (colNotes === -1 && (title.includes("note") || title.includes("catatan") || title.includes("tebakan") || title.includes("pax") || title.includes("keterangan") || title.includes("jumlah"))) {
      colNotes = c + 1;
    } else if (colTime === -1 && (title.includes("waktu") || title.includes("time") || title.includes("tanggal") || title.includes("konfirmasi") || title.includes("date"))) {
      colTime = c + 1;
    }
  }

  // Tetapkan posisi default yang tidak saling bertabrakan jika ada header yang belum ditulis
  const used = {};
  function claim(current, preferred) {
    if (current > 0) {
      used[current] = true;
      return current;
    }
    let idx = preferred;
    while (used[idx]) idx++;
    used[idx] = true;
    return idx;
  }

  if (colUid > 0) used[colUid] = true;
  colName = claim(colName, 1);
  colLink = claim(colLink, 2);
  colStatus = claim(colStatus, 3);
  colNotes = claim(colNotes, 4);
  colTime = claim(colTime, 5);

  const totalCols = Math.max(scanCols, colName, colLink, colStatus, colNotes, colTime, colUid);

  return {
    uid: colUid,
    name: colName,
    link: colLink,
    status: colStatus,
    notes: colNotes,
    time: colTime,
    totalCols: totalCols
  };
}

/**
 * Helper pembuat link undangan personal
 */
function buildPersonalLink(name, uid) {
  const base = String(BASE_URL_UNDANGAN || "").replace(/\/+$/, "");
  return base + "/?to=" + encodeURIComponent(name) + "&uid=" + encodeURIComponent(uid);
}

/**
 * Generate Link Undangan untuk semua nama tamu di sheet aktif
 */
function generateUIDAndLinks() {
  const sheet = getTargetSheet(true);
  let lastRow = sheet.getLastRow();

  if (lastRow === 0) {
    try {
      SpreadsheetApp.getUi().alert("Sheet masih kosong. Isi nama tamu di kolom Nama (mulai baris 2), lalu jalankan lagi.");
    } catch (e) {}
    return;
  }

  // Jika baris 1 ternyata sudah berisi nama tamu (user lupa membuat header), sisipkan header otomatis di baris 1
  const row1Preview = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), DEFAULT_HEADERS.length)).getValues()[0];
  if (!looksLikeHeaderRow(row1Preview)) {
    sheet.insertRowBefore(1);
    sheet.getRange(1, 1, 1, DEFAULT_HEADERS.length).setValues([DEFAULT_HEADERS]);
    styleHeaderRow(sheet, DEFAULT_HEADERS.length);
    lastRow = sheet.getLastRow();
  }

  if (lastRow < 2) {
    try {
      SpreadsheetApp.getUi().alert("Belum ada data nama tamu mulai baris 2. Silakan isi nama tamu terlebih dahulu.");
    } catch (e) {}
    return;
  }

  const mapping = getColumnMapping(sheet);

  // Pastikan header Link, Kehadiran, Notes, Waktu Konfirmasi terisi jika masih kosong
  const headerVals = sheet.getRange(1, 1, 1, mapping.totalCols).getValues()[0];
  if (!String(headerVals[mapping.name - 1] || "").trim()) sheet.getRange(1, mapping.name).setValue("Nama");
  if (!String(headerVals[mapping.link - 1] || "").trim()) sheet.getRange(1, mapping.link).setValue("Link");
  if (!String(headerVals[mapping.status - 1] || "").trim()) sheet.getRange(1, mapping.status).setValue("Kehadiran");
  if (!String(headerVals[mapping.notes - 1] || "").trim()) sheet.getRange(1, mapping.notes).setValue("Notes");
  if (!String(headerVals[mapping.time - 1] || "").trim()) sheet.getRange(1, mapping.time).setValue("Waktu Konfirmasi");

  const numRows = lastRow - 1;
  const nameValues = sheet.getRange(2, mapping.name, numRows, 1).getDisplayValues();
  const linkValues = sheet.getRange(2, mapping.link, numRows, 1).getDisplayValues();
  const uidValues = mapping.uid > 0 ? sheet.getRange(2, mapping.uid, numRows, 1).getDisplayValues() : null;

  let updatedCount = 0;

  for (let i = 0; i < numRows; i++) {
    const name = String(nameValues[i][0] || "").trim();
    if (!name) continue;

    const existingLink = String(linkValues[i][0] || "").trim();
    let uid = uidValues ? String(uidValues[i][0] || "").trim() : "";
    if (!uid) uid = extractUidFromLink(existingLink);
    if (!uid) uid = generateRandomUID(8);

    if (uidValues && !String(uidValues[i][0] || "").trim()) {
      uidValues[i][0] = uid;
    }

    linkValues[i][0] = buildPersonalLink(name, uid);
    updatedCount++;
  }

  if (updatedCount > 0) {
    sheet.getRange(2, mapping.link, numRows, 1).setValues(linkValues);
    if (uidValues) {
      sheet.getRange(2, mapping.uid, numRows, 1).setValues(uidValues);
    }
    SpreadsheetApp.flush();
  }

  try {
    const ui = SpreadsheetApp.getUi();
    if (ui) ui.alert("Berhasil membuat Link Undangan untuk " + updatedCount + " tamu di sheet '" + sheet.getName() + "'!");
  } catch (e) {}
}

/**
 * Normalisasi status kehadiran (Hadir / Tidak Hadir)
 */
function normalizeAttendance(raw) {
  const v = String(raw || "").trim().toLowerCase();
  if (v === "hadir" || v === "attending" || v === "yes" || v === "ya") return "Hadir";
  if (v === "tidak" || v === "tidak hadir" || v === "not_attending" || v === "no") return "Tidak Hadir";
  return "";
}

/**
 * Susun teks Notes yang general dari payload (bisa menampung tebakan Boy/Girl, Pax, atau catatan umum)
 */
function formatNotesFromPayload(payload) {
  if (payload.notes !== undefined && payload.notes !== null && String(payload.notes).trim() !== "") {
    return String(payload.notes).trim();
  }

  const parts = [];
  const guess = String(payload.guess || payload.genderGuess || "").trim();
  if (guess) {
    const gl = guess.toLowerCase();
    if (gl === "boy" || gl === "team boy" || gl === "laki-laki") parts.push("Tebakan: Boy");
    else if (gl === "girl" || gl === "team girl" || gl === "perempuan") parts.push("Tebakan: Girl");
    else parts.push(guess);
  }

  if (payload.pax !== undefined && payload.pax !== null && String(payload.pax).trim() !== "") {
    parts.push(String(payload.pax).trim() + " Pax");
  }

  const extra = String(payload.message || payload.catatan || "").trim();
  if (extra) parts.push(extra);

  return parts.length > 0 ? parts.join(" · ") : "-";
}

/**
 * Deteksi nilai tebakan (boy/girl) dari kolom Notes jika ada
 */
function parseGuessFromNotes(notesText) {
  const lower = String(notesText || "").toLowerCase();
  if (/\bboy\b/.test(lower)) return "boy";
  if (/\bgirl\b/.test(lower)) return "girl";
  return "";
}

/**
 * Handle API GET:
 * - Dengan ?uid=... : Cek data & status konfirmasi tamu tersebut
 * - Tanpa parameter : Ringkasan jumlah tamu & kehadiran
 */
function doGet(e) {
  try {
    const sheet = getTargetSheet(false);
    if (!sheet || sheet.getLastRow() < 2) {
      return jsonResponse(
        e && e.parameter && e.parameter.uid
          ? { status: "success", found: false, uid: String(e.parameter.uid).trim() }
          : { status: "ok", totalGuests: 0, attending: 0, notAttending: 0 }
      );
    }

    const mapping = getColumnMapping(sheet);
    const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, mapping.totalCols).getValues();

    // 1. Lookup tamu berdasarkan UID (cek kolom Link atau kolom UID jika ada)
    if (e && e.parameter && e.parameter.uid) {
      const targetUid = String(e.parameter.uid).trim().toLowerCase();
      for (let i = 0; i < data.length; i++) {
        const linkVal = String(data[i][mapping.link - 1] || "");
        const linkUid = extractUidFromLink(linkVal).toLowerCase();
        const colUidVal = mapping.uid > 0 ? String(data[i][mapping.uid - 1] || "").trim().toLowerCase() : "";

        if ((linkUid && linkUid === targetUid) || (colUidVal && colUidVal === targetUid)) {
          const statusRaw = String(data[i][mapping.status - 1] || "").trim();
          const notesRaw = String(data[i][mapping.notes - 1] || "").trim();
          const timeVal = data[i][mapping.time - 1];
          const attendanceCode =
            statusRaw.toLowerCase() === "hadir" ? "hadir"
            : statusRaw ? "tidak"
            : "";

          return jsonResponse({
            status: "success",
            found: true,
            uid: linkUid || colUidVal || String(e.parameter.uid).trim(),
            name: String(data[i][mapping.name - 1] || "").trim(),
            attendance: attendanceCode,
            notes: notesRaw,
            guess: parseGuessFromNotes(notesRaw),
            submittedAt: timeVal instanceof Date ? timeVal.toISOString() : (timeVal ? String(timeVal) : "")
          });
        }
      }
      return jsonResponse({ status: "success", found: false, uid: String(e.parameter.uid).trim() });
    }

    // 2. Ringkasan statistik RSVP
    let attending = 0;
    let notAttending = 0;

    for (let i = 0; i < data.length; i++) {
      const st = String(data[i][mapping.status - 1] || "").trim().toLowerCase();
      if (st === "hadir") attending++;
      else if (st) notAttending++;
    }

    return jsonResponse({
      status: "ok",
      totalGuests: data.length,
      attending: attending,
      notAttending: notAttending
    });
  } catch (err) {
    return jsonResponse({ status: "error", message: err.toString() });
  }
}

/**
 * Handle API POST: Menerima RSVP (Nama, Hadir/Tidak, Notes, Waktu Konfirmasi)
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ status: "error", message: "No data received" });
    }

    const payload = JSON.parse(e.postData.contents);
    const uid = payload.uid ? String(payload.uid).trim() : "";
    const name = payload.name ? String(payload.name).trim() : "";
    const invitedAs = payload.invitedAs ? String(payload.invitedAs).trim() : "";
    const statusLabel = normalizeAttendance(payload.attendance || payload.rsvpStatus);
    const notesText = formatNotesFromPayload(payload);
    const now = new Date();

    if (!name && !uid) {
      return jsonResponse({ status: "error", message: "Nama wajib diisi" });
    }
    if (!statusLabel) {
      return jsonResponse({ status: "error", message: "Status kehadiran wajib diisi" });
    }

    const sheet = getTargetSheet(false);
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, DEFAULT_HEADERS.length).setValues([DEFAULT_HEADERS]);
      styleHeaderRow(sheet, DEFAULT_HEADERS.length);
    }

    const lastRow = sheet.getLastRow();
    const mapping = getColumnMapping(sheet);
    let rowIndexToUpdate = -1;

    // Prioritas 1: Cocokkan berdasarkan UID di kolom Link (atau kolom UID jika ada)
    if (uid && lastRow >= 2) {
      const targetUid = uid.toLowerCase();
      const links = sheet.getRange(2, mapping.link, lastRow - 1, 1).getDisplayValues();
      const uids = mapping.uid > 0 ? sheet.getRange(2, mapping.uid, lastRow - 1, 1).getDisplayValues() : null;

      for (let i = 0; i < links.length; i++) {
        const linkUid = extractUidFromLink(links[i][0]).toLowerCase();
        const colUid = uids ? String(uids[i][0] || "").trim().toLowerCase() : "";
        if ((linkUid && linkUid === targetUid) || (colUid && colUid === targetUid)) {
          rowIndexToUpdate = i + 2;
          break;
        }
      }
    }

    // Prioritas 2: Cocokkan berdasarkan Nama
    if (rowIndexToUpdate === -1 && lastRow >= 2) {
      const searchNames = [name, invitedAs]
        .map(function (n) { return n.toLowerCase(); })
        .filter(function (n) { return n && n !== "tamu undangan"; });
      if (searchNames.length > 0) {
        const names = sheet.getRange(2, mapping.name, lastRow - 1, 1).getDisplayValues();
        for (let i = 0; i < names.length; i++) {
          const rowName = String(names[i][0] || "").trim().toLowerCase();
          if (searchNames.indexOf(rowName) !== -1) {
            rowIndexToUpdate = i + 2;
            break;
          }
        }
      }
    }

    if (rowIndexToUpdate > 0) {
      if (name) {
        const existingName = String(sheet.getRange(rowIndexToUpdate, mapping.name).getValue() || "").trim();
        if (!existingName) {
          sheet.getRange(rowIndexToUpdate, mapping.name).setValue(name);
        }
      }
      sheet.getRange(rowIndexToUpdate, mapping.status).setValue(statusLabel);
      sheet.getRange(rowIndexToUpdate, mapping.notes).setValue(notesText);
      sheet.getRange(rowIndexToUpdate, mapping.time).setValue(now);

      return jsonResponse({
        status: "success",
        action: "updated",
        data: {
          uid: uid || extractUidFromLink(sheet.getRange(rowIndexToUpdate, mapping.link).getValue()),
          name: name || String(sheet.getRange(rowIndexToUpdate, mapping.name).getValue() || ""),
          attendance: statusLabel,
          notes: notesText,
          submittedAt: now.toISOString()
        }
      });
    } else {
      // Mode Publik: Buat baris baru otomatis dengan 5 kolom saja
      const newUid = uid || generateRandomUID(8);
      const effectiveName = name || invitedAs || "Tamu";
      const link = buildPersonalLink(effectiveName, newUid);

      const newRow = [];
      for (let c = 1; c <= mapping.totalCols; c++) {
        if (mapping.uid > 0 && c === mapping.uid) newRow.push(newUid);
        else if (c === mapping.name) newRow.push(effectiveName);
        else if (c === mapping.link) newRow.push(link);
        else if (c === mapping.status) newRow.push(statusLabel);
        else if (c === mapping.notes) newRow.push(notesText);
        else if (c === mapping.time) newRow.push(now);
        else newRow.push("");
      }

      sheet.appendRow(newRow);

      return jsonResponse({
        status: "success",
        action: "created",
        data: {
          uid: newUid,
          name: effectiveName,
          attendance: statusLabel,
          notes: notesText,
          submittedAt: now.toISOString()
        }
      });
    }
  } catch (err) {
    return jsonResponse({ status: "error", message: err.toString() });
  }
}

/**
 * Helper response JSON
 */
function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
