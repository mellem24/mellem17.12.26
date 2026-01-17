# Mellem - B2B Commerce Platform

## Overview

Mellem is a B2B e-commerce platform connecting premium suppliers with verified professional buyers. The application features a multi-role system (admin, supplier, buyer) with profile approval workflows, product catalog management, shopping cart functionality, and order processing.

The stack uses React with TypeScript on the frontend, Express.js on the backend, PostgreSQL with Drizzle ORM for data persistence, and Replit Auth for authentication. The UI is built with shadcn/ui components and Tailwind CSS.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, bundled via Vite
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state, Zustand for client state (cart)
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens (CSS variables for theming)
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Replit Auth (OpenID Connect) with session-based auth stored in PostgreSQL
- **API Design**: RESTful endpoints with Zod schema validation shared between client and server
- **File Structure**:
  - `server/` - Express routes, database connection, storage layer
  - `client/src/` - React application code
  - `shared/` - Shared types, schemas, and route definitions

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Key Tables**:
  - `users` / `sessions` - Mandatory Replit Auth tables
  - `profiles` - Extended user info (role, business details, approval status)
  - `products` - Supplier product catalog
  - `categories` - Product categorization
  - `orders` / `orderItems` - Order management

### Authentication Flow
- Uses Replit Auth integration via OpenID Connect
- Session management with `connect-pg-simple` storing sessions in PostgreSQL
- Profiles table extends user data with business-specific fields
- Role-based access control: admin, supplier, buyer
- New users must complete registration to create a profile (pending approval)

### Build System
- Development: Vite dev server with HMR, proxied through Express
- Production: Vite builds static assets, esbuild bundles server code
- Output: `dist/public/` for client, `dist/index.cjs` for server

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connection via `DATABASE_URL` environment variable
- **Drizzle Kit**: Database migrations with `drizzle-kit push`

### Authentication
- **Replit Auth**: OpenID Connect provider at `https://replit.com/oidc`
- **Session Secret**: `SESSION_SECRET` environment variable required

### File Storage
- **Google Cloud Storage**: Object storage integration via `@google-cloud/storage`
- **Uppy**: Client-side file upload handling with presigned URLs
- Configured through Replit's sidecar service at `http://127.0.0.1:1106`

### Key NPM Dependencies
- `drizzle-orm` / `drizzle-kit` - Database ORM and migrations
- `@tanstack/react-query` - Server state management
- `zod` - Schema validation (shared client/server)
- `passport` / `openid-client` - Authentication
- `express-session` / `connect-pg-simple` - Session management
- `zustand` - Client-side state (shopping cart)
- `wouter` - Lightweight routing
- `@radix-ui/*` - UI primitives
- `tailwindcss` - Styling