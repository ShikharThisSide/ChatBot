# PulseChat

Premium real-time chat platform with:

- Next.js 15 + Tailwind CSS frontend
- Express + Socket.io API server
- MongoDB persistence with Mongoose
- JWT auth
- AI companion chat powered by OpenAI
- Delivery receipts, typing, presence, reactions, edit/delete, search, themes

## Structure

- `client` - Next.js app router frontend
- `server` - Express API, Socket.io realtime layer, MongoDB models

## Quick start

1. Install dependencies:

```bash
npm install
```

2. Copy env templates:

```bash
cp client/.env.example client/.env.local
cp server/.env.example server/.env
```

3. Start MongoDB locally or provide a hosted connection string.

4. Run both apps:

```bash
npm run dev
```

Frontend: `http://localhost:3000`
Backend: `http://localhost:4000`

## Production notes

- Replace the local upload stub with S3, Cloudinary, or Vercel Blob.
- Store JWT refresh tokens securely with rotation if you need persistent sessions.
- Add Web Push or FCM for production push notifications.
- For real end-to-end encryption, add per-device key exchange and client-side message encryption before send.

