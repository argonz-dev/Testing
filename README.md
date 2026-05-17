# 🎫 Discord Ticket Bot

Bot Discord untuk sistem ticket support. User bisa membuat ticket, dan staff bisa mengelola ticket dengan mudah.

## Fitur

- 📩 **Panel Ticket** — Embed + tombol untuk buat ticket di channel manapun
- 📝 **Modal Form** — User mengisi subjek & deskripsi saat buat ticket
- 🔒 **Private Channel** — Setiap ticket dibuat di channel private (hanya user & staff)
- 🗑️ **Close Ticket** — Tombol/command untuk tutup ticket dengan konfirmasi
- 📜 **Transcript** — Log percakapan otomatis dikirim ke channel `#ticket-logs`
- ➕ **Add/Remove User** — Tambah atau hapus user dari ticket

## Cara Setup

### 1. Buat Bot di Discord Developer Portal

1. Buka https://discord.com/developers/applications
2. Klik **"New Application"** → beri nama → Create
3. Masuk ke tab **"Bot"** → klik **"Add Bot"**
4. Copy **Bot Token** (simpan, jangan share!)
5. Aktifkan semua **Privileged Gateway Intents**:
   - Presence Intent ✅
   - Server Members Intent ✅
   - Message Content Intent ✅

### 2. Invite Bot ke Server

Masuk ke tab **OAuth2 → URL Generator**:
- Scopes: `bot`, `applications.commands`
- Bot Permissions: `Administrator` (atau minimal: Manage Channels, Send Messages, Embed Links, Read Message History, Manage Roles)

Copy URL dan buka di browser untuk invite bot.

### 3. Setup Project

```bash
# Clone repository
git clone https://github.com/argonz-dev/Testing.git
cd Testing

# Install dependencies
npm install

# Copy file konfigurasi
cp .env.example .env
```

### 4. Isi File `.env`

```env
BOT_TOKEN=paste_token_bot_disini
GUILD_ID=id_server_discord_kamu
STAFF_ROLE_ID=id_role_staff_yang_bisa_lihat_ticket
```

**Cara dapat ID:**
- Aktifkan Developer Mode di Discord (Settings → Advanced → Developer Mode)
- Klik kanan server → Copy Server ID → `GUILD_ID`
- Klik kanan role → Copy Role ID → `STAFF_ROLE_ID`

### 5. Jalankan Bot

```bash
# Production
npm start

# Development (auto-restart)
npm run dev
```

### 6. Setup Panel Ticket

Di server Discord, ketik slash command di channel yang diinginkan:
```
/setup-ticket
```

Akan muncul embed dengan tombol "Buat Ticket".

## Commands

| Command | Deskripsi | Permission |
|---------|-----------|------------|
| `/setup-ticket` | Pasang panel ticket di channel | Admin |
| `/close` | Tutup ticket (di channel ticket) | Semua |
| `/add-user @user` | Tambah user ke ticket | Semua |
| `/remove-user @user` | Hapus user dari ticket | Semua |

## Cara Kerja

```
User klik "Buat Ticket"
    → Muncul form (subjek + deskripsi)
    → Bot buat channel private di category "📋 Tickets"
    → Staff & user bisa chat di sana
    → Klik "Tutup Ticket" atau /close
    → Konfirmasi → Transcript dikirim ke #ticket-logs
    → Channel dihapus setelah 10 detik
```

## Opsional: Channel Ticket Logs

Buat channel bernama `ticket-logs` di server Discord Anda. Bot akan otomatis mengirim transcript (file .txt) ke channel tersebut setiap kali ticket ditutup.

## Tech Stack

- **Node.js** v18+
- **discord.js** v14
- **dotenv** untuk environment variables

## Troubleshooting

| Masalah | Solusi |
|---------|--------|
| Bot tidak merespon slash command | Tunggu ~1 jam (propagasi global) atau restart bot |
| "Missing Permissions" | Pastikan bot punya permission Administrator atau Manage Channels |
| Ticket tidak terbuat | Cek apakah `STAFF_ROLE_ID` sudah benar di .env |
| Transcript tidak terkirim | Buat channel bernama `ticket-logs` di server |

## License

MIT
