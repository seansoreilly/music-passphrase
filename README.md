# Music Passphrase - AI Music Artist Passphrase Generator

## 📋 Project Overview

**Music Passphrase** is a modern web application built to generate memorable passphrases using AI technology. This project uses LLMs via the OpenRouter API to create human-readable passphrases, built from real song titles by the music artist the user enters.

This project is enhanced with **Task Master AI** for intelligent project management and development workflow optimization.

### 🎯 Core Functionality

- **Music Artist-based Generation**: Users input music artist names to generate contextually relevant passphrases.
- **Customization Options**:
  - Toggle to add numbers to passphrases.
  - Toggle to add special characters.
  - Toggle to include spaces.
  - Length slider (5 to 40 characters by default).
  - 0 to 4 random words, picked in the browser with `crypto.getRandomValues` from the [EFF large wordlist](https://www.eff.org/dice) (7,776 words, by the Electronic Frontier Foundation, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and added after the artist part, on top of the length.
- **Strength guidance**: song titles are guessable, so the estimate shown counts only the random parts (random words, number, symbol). Treat artist-based text as worth zero.
- **Multiple Outputs**: Generates 5 passphrases per request.
- **Copy to Clipboard**: One-click copying of generated passphrases.
- **Responsive UI**: Modern, mobile-friendly interface.

## 🏗️ Technical Architecture

### Frontend Stack

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 6
- **UI Components**: shadcn/ui with Radix UI primitives
- **Styling**: Tailwind CSS 3
- **Routing**: React Router DOM 7
- **State Management**: React state, with settings persisted in `localStorage`
- **HTTP Client**: TanStack React Query 5
- **AI Integration**: OpenRouter chat completions API (plain `fetch`)
- **Analytics**: Google Analytics events, Vercel Speed Insights
- **Backend**: Vercel Serverless Functions

### Development Tools

- **AI-Powered Project Management**: Task Master AI for intelligent task planning and execution
- **Code Generation**: Cursor AI integration for enhanced development workflow
- **Advanced Linting**: ESLint with React-specific rules
- **Type Safety**: Full TypeScript implementation with strict configuration

## 📁 Project Structure

```
music-passphrase/
├── .taskmaster/             # Task Master AI project management
│   ├── config.json          # AI model configuration
│   ├── tasks/               # Task definitions and tracking
│   ├── reports/             # Complexity analysis reports
│   ├── templates/           # Project templates and examples
│   └── docs/                # Project documentation
├── src/
│   ├── api/                 # API integration layer
│   │   ├── generate.ts      # Client call to the backend endpoint
│   │   └── health.ts        # Health status helper
│   ├── components/
│   │   └── ui/              # shadcn/ui components
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Utility functions
│   ├── pages/
│   │   ├── Index.tsx        # Main application page
│   │   └── NotFound.tsx     # 404 page
│   ├── App.tsx              # Main app component
│   └── main.tsx             # Application entry point
├── api/                     # Vercel serverless functions
│   ├── generate-passphrases.ts # Backend API endpoint
│   └── _lib/                # Request validation, prompt and formatting (with tests)
├── public/                  # Static assets
├── doc/                     # Project documentation
├── .vercel/                 # Vercel deployment configuration and cache
└── logs/                    # Application logs
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ & npm (or yarn/pnpm)
- An OpenRouter API key

### Environment Setup

#### 1. Get an OpenRouter API Key

- Go to [openrouter.ai](https://openrouter.ai)
- Sign up or log in
- Navigate to the Keys section
- Create a new API key and copy it

#### 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
# OpenRouter API Configuration (read by the serverless function only)
OPENROUTER_API_KEY=your_openrouter_api_key_here

# Optional: Maximum passphrase length (defaults to 40)
MAX_PASSPHRASE_LENGTH=40
VITE_MAX_PASSPHRASE_LENGTH=40
```

**For Vercel Deployment:**

1. Go to your Vercel project dashboard
2. Navigate to Settings → Environment Variables
3. Add your environment variables for all environments (Production, Preview, Development)

### Development Setup

1. **Clone the repository**:

   ```bash
   git clone https://github.com/seansoreilly/music-passphrase.git
   cd music-passphrase
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Start the development server**:

   ```bash
   npm run dev
   ```

   The app will be available at `http://localhost:8080/` (or the port shown in your terminal).

### Available Scripts

- `npm run dev`: Starts the development server
- `npm run build`: Builds the application for production
- `npm run build:dev`: Builds the application in development mode
- `npm run lint`: Lints the codebase using ESLint
- `npm run typecheck`: Type-checks the app and Node configs
- `npm test`: Runs the API unit tests (`api/_lib/*.test.ts`), then the page tests (`src/**/*.test.tsx`, Vitest and jsdom)
- `npm run preview`: Serves the production build locally for preview

## 🤖 AI-Powered Development

This project utilizes advanced AI tools for enhanced development:

### Task Master AI Integration

- **Intelligent Task Planning**: Automated task breakdown and dependency management
- **Complexity Analysis**: AI-powered assessment of task complexity
- **Progress Tracking**: Automated progress monitoring and reporting
- **Research-Backed Development**: Integration with AI research capabilities

To work with Task Master:

- Task definitions are stored in `.taskmaster/tasks/`
- Use the integrated AI tools for task management
- Configuration is managed through `.taskmaster/config.json`

### Development Workflow

1. **Task Planning**: AI generates and organizes development tasks
2. **Implementation**: Code generation with AI assistance
3. **Testing**: Automated testing strategy generation
4. **Documentation**: AI-assisted documentation updates

## 🔧 Current Implementation Status

### ✅ Completed Features

- Modern React application with TypeScript
- Comprehensive UI component library from shadcn/ui
- Responsive design implemented with Tailwind CSS
- Form handling and validation using React Hook Form and Zod
- Toast notifications for user feedback
- Copy-to-clipboard functionality for generated passphrases
- Vercel deployment configuration
- Integration with OpenRouter API for passphrase generation
- Clear error state with retry if the API fails (no client-side fallback passphrases)
- AI-powered project management with Task Master
- Advanced development tooling integration

### 🔌 API Integration Details

**Endpoint**: `/api/generate-passphrases`

- **Method**: POST
- **Models**: tried in order via OpenRouter, first usable response wins (see `MODELS` in `api/_lib/passphrase.ts`)
- **Failure handling**: The UI shows an error and a Try again button; no passphrases are generated client-side

**Request Format**:

```json
{
  "keywords": "your music artist here",
  "addNumber": true,
  "addSpecialChar": false,
  "includeSpaces": true,
  "length": 10
}
```

**Response Format**:

```json
{
  "passphrases": [
    "Artist-inspired-passphrase-1",
    "Artist-inspired-passphrase-2"
    // ... up to 5 passphrases
  ],
  "success": true
}
```

## 🚀 Deployment

This project is optimized for deployment on Vercel:

1. **Environment Variables**: Set your `OPENROUTER_API_KEY` in Vercel project settings
2. **Automatic Deployment**: Connected to GitHub for automatic deployments
3. **Build Configuration**:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Framework: Vite

## 🔮 Future Development

### Planned Enhancements

1. **Enhanced AI Features**:

   - Multiple AI model support
   - Advanced passphrase customization
   - Intelligent strength analysis

2. **User Experience**:

   - User accounts and passphrase history
   - Export functionality (TXT, CSV, JSON)
   - Advanced customization options
   - Passphrase strength visualization

3. **Backend Improvements**:

   - Supabase integration for data persistence
   - Advanced error handling and logging
   - API rate limiting and caching

4. **Development Tools**:
   - Performance monitoring
   - Advanced analytics integration

## 🤝 Contributing

Contributions are welcome! This project uses AI-assisted development:

1. **Task Management**: Check `.taskmaster/tasks/` for current development tasks
2. **Code Standards**: Follow the established TypeScript and React patterns
3. **AI Integration**: Leverage the Task Master AI tools for planning and implementation

## 📄 License

This project is under the MIT License.

---

_Generate memorable passphrases from your favorite music artists with AI-powered intelligence._
