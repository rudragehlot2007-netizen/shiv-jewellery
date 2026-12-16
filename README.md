# SHIV JEWELRY — Luxury E-Commerce Platform

A cinematic, black-and-gold luxury jewelry e-commerce platform built with **Next.js App Router**, **TypeScript**, **GSAP + ScrollTrigger**, **Supabase**, and **Razorpay** (INR ₹).

## Key Features

- **Brand Identity & Design System**: Deep obsidian (`#070606`), charcoal (`#111010`), metallic gold (`#d4af37`), champagne (`#f1d994`), Cormorant Garamond editorial serif & Plus Jakarta Sans typography.
- **Scroll-Controlled 3D Frame Animations**:
  - **Animation 1 (Floral Necklace)**: 240 WebP frames in `public/animations/floral/`
  - **Animation 2 (Bridal Necklace)**: 240 WebP frames in `public/animations/bridal/`
  - Rendered via HTML5 `<canvas>` with DPR scaling, progressive keyframe preloading, GSAP ScrollTrigger pinning, and graceful fallback.
- **Full E-Commerce Experience**:
  - Category, collection, price ceiling, search, and sort filters (`/products`, `/collections`)
  - Product detail pages with image zoom, variants, specifications, JSON-LD SEO, and reviews (`/products/[slug]`)
  - Persistent Shopping Bag drawer, Quick-View modal, Wishlist, and Coupon validation (`SHIV10`, `ATELIER5000`)
- **Razorpay India Payments**:
  - Server-side order creation (`/api/payments/razorpay/create-order`) with authoritative price recomputation
  - HMAC-SHA256 signature verification (`/api/payments/razorpay/verify`) with duplicate-order protection
- **Supabase Backend & Admin Atelier**:
  - Complete PostgreSQL schema + RLS policies in `database/schema.sql` and demo seed in `database/seed.sql`
  - Customer accounts (`/login`, `/account`), Order Tracking (`/track`), and Server-Protected Admin Dashboard (`/admin`)

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your credentials:
   - `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` (required for live/test Razorpay checkout)
   - `NEXT_PUBLIC_WHATSAPP_NUMBER` (e.g. `919876543210` to enable the floating WhatsApp concierge button)
   - `ADMIN_EMAILS` (comma-separated admin emails for `/admin`)

3. **Initialize Supabase Database**:
   - Open your Supabase Dashboard → **SQL Editor** → **New Query**
   - Paste and run `database/schema.sql`
   - Paste and run `database/seed.sql`

4. **Run locally**:
   ```bash
   npm run dev
   ```

## Deployment (Vercel)

1. Push the repository to GitHub (`.env.local` is gitignored).
2. Import the project in **Vercel**.
3. Add all environment variables from `.env.example` in Vercel Project Settings → Environment Variables.
4. Set `NEXT_PUBLIC_SITE_URL` to your production domain and deploy.
