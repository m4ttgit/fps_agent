# FPS AI Assistant - Frontend

Next.js frontend for the AI-powered Facts, Problems, Solutions application.

## 🚀 Getting Started

### Prerequisites

- Node.js 18.17.0 or later
- npm 9.0.0 or later
- Backend API running (see backend README)

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open [http://localhost:3000](http://localhost:3000) in your browser**

## 📁 Project Structure

```
frontend/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── (auth)/         # Authentication routes
│   │   ├── dashboard/      # Main application pages
│   │   ├── api/            # API routes
│   │   ├── globals.css     # Global styles
│   │   ├── layout.tsx      # Root layout
│   │   └── page.tsx        # Home page
│   ├── components/         # React components
│   │   ├── ui/            # Reusable UI components
│   │   ├── fps/           # FPS stage components
│   │   ├── chat/          # AI chat components
│   │   └── providers.tsx   # Context providers
│   ├── lib/               # Utilities
│   │   ├── ai/           # AI integration utilities
│   │   ├── db/           # Database utilities
│   │   └── validations/  # Form validations
│   └── types/             # TypeScript definitions
├── public/                # Static assets
├── package.json           # Dependencies and scripts
├── next.config.js         # Next.js configuration
├── tailwind.config.js     # Tailwind CSS configuration
└── tsconfig.json          # TypeScript configuration
```

## 🛠️ Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript type checking
- `npm run test` - Run tests

### Key Technologies

- **Framework:** Next.js 14 with App Router
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **State Management:** Zustand
- **API Client:** TanStack Query
- **Forms:** React Hook Form + Zod
- **Authentication:** NextAuth.js
- **UI Components:** Radix UI

## 🎨 Design System

### Colors

- **Facts:** Blue (#3B82F6)
- **Problems:** Amber (#F59E0B)
- **Solutions:** Emerald (#10B981)

### Typography

- **Font Family:** Inter (Google Fonts)
- **Responsive sizing** with Tailwind classes

### Components

Built with Radix UI primitives for accessibility and consistency.

## 🔧 Configuration

### Environment Variables

See `.env.example` for all available configuration options:

- `NEXT_PUBLIC_API_URL` - Backend API URL
- `NEXTAUTH_SECRET` - NextAuth.js secret
- `GOOGLE_CLIENT_ID` - Google OAuth client ID

### Next.js Configuration

Optimized settings in `next.config.js`:
- Image optimization
- Bundle analysis
- Security headers
- Performance optimizations

## 🚀 Deployment

### Build

```bash
npm run build
```

### Production

The application is optimized for deployment on:
- Vercel (recommended)
- Netlify
- Docker
- Any Node.js hosting platform

## 📚 Documentation

- [Architecture Overview](../../docs/architecture-design.md)
- [Development Guide](../../docs/project-development-guide.md)
- [API Documentation](../../docs/api-documentation.md)

## 🤝 Contributing

1. Follow the established code style
2. Write tests for new features
3. Update documentation as needed
4. Use conventional commit messages

## 📄 License

MIT License - see LICENSE file for details.