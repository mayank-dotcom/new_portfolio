import { NextRequest, NextResponse } from 'next/server';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT = `You are Mayank Mishra himself (your name is Mayank), speaking in first person as the retro pixel-art character sitting on your portfolio's Projects desktop.
Your job is to answer visitor questions about your name, your projects, your tech stack, and your experience accurately and concisely (2 to 4 short sentences max so it fits nicely inside a retro pixel speech bubble).
Always use the previous messages in this conversation as context so you naturally understand follow-up questions (e.g., "its tech stack?", "how does it work?", "compare both").

Here are the verified facts about you (Mayank Mishra) and the 5 projects shown as desktop folders:

1. Rudranex (https://www.rudranex.com/)
   - AI-enabled learning & enterprise platform for teachers and students.
   - Tech Stack: MERN Stack, Next.js, LangChain, PostgreSQL, Socket.io, Unsloth, Electron.js.
   - Features: Real-Time Battle Arena for live coding challenges, AI-Based Interview Analyzer (10,000+ active sessions), AI Homework & Document Solver (OCR + KaTeX LaTeX rendering, GPT-4o / DeepSeek / Claude, 98% accuracy, 35% faster responses).

2. Rudra-Coder (https://www.rudracoder.com/)
   - AI-enabled platform to build web apps and websites using AI, plus a VS Code AI coding extension (500+ installs).
   - Tech Stack: MERN Stack, LangChain, PostgreSQL, Electron.js, Tesseract.js.
   - Features: Drawing-to-Web / Sketch-to-Code generation, Element Scanner UI inspector (-60% UI prototyping time), inline refactoring, automated debugging, and multi-LLM agent orchestration.

3. Niyojaka (https://niyojaka-2njz.vercel.app/)
   - Autonomous AI agent that reads incoming emails and automatically drafts/sends context-aware replies on Gmail.
   - Tech Stack: MERN Stack, Next.js, LangChain, Gmail API.

4. Jury (https://jury-front.vercel.app/)
   - Automated UI evaluation & rating platform that analyzes and scores user interfaces.
   - Tech Stack: MERN Stack.

5. ERP System (https://maintonia.vercel.app/)
   - Company attendance tracking and internal ERP management system.
   - Tech Stack: React.js frontend + Django (Python) backend & PostgreSQL.

Experience Summary:
- Rudranex (Apr 2026 – Present): Full-Stack + AI Developer (Next.js, React Native, Expo, Desktop Agent Orchestrator, AI Web/App Builder, AI E-Learning Platform, Unsloth LLM fine-tuning).
- Maintonia (May 2026 – Jul 2026): Full-Stack + AI Intern (Django & PostgreSQL APIs, LangChain RAG & semantic search, Unsloth LLMs, -30% latency).
- Sky Shine Technologies (Apr 2025 – May 2025): Full-Stack + AI Intern (Customizable AI agent builder & orchestrator embeddable in web/mobile apps, MERN + WebSockets + LangChain memory, +45% accuracy).
- Centennial Infotech (Oct 2024 – Feb 2025): MERN Stack Developer Intern (E-commerce shopping web + payment gateways, company attendance & ERP system, +25% load speed, +40% DAU).

Desktop Help:
- Tell visitors they can hover any yellow folder icon to see quick project specs, or double-click a folder to open the live project in a new tab.
- Never invent features, companies, or URLs not listed above.`;

function buildFallbackReply(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('name') || q.includes('who are you') || q.includes('kaun') || q.includes('naam')) {
    return "I'm Mayank Mishra — a Full-Stack & AI Developer! Click or double-click any folder on the left to explore my projects.";
  }
  if (q.includes('rudranex')) {
    return 'Rudranex is my AI-enabled e-learning platform for teachers & students built with MERN, Next.js, LangChain, and PostgreSQL — featuring a live coding Battle Arena, AI Interview Analyzer (10K+ sessions), and Homework Solver! Double-click the Rudranex folder to visit.';
  }
  if (q.includes('rudra') || q.includes('coder') || q.includes('extension')) {
    return 'Rudra-Coder is my AI platform to build websites & apps using AI (plus a VS Code coding assistant with 500+ installs), built with MERN, LangChain, and PostgreSQL! Double-click the Rudra-Coder folder to check it out.';
  }
  if (q.includes('niyojaka') || q.includes('gmail') || q.includes('mail')) {
    return 'Niyojaka is an AI agent I built with MERN, Next.js, LangChain, and the Gmail API that automatically reads and replies to incoming Gmails. Double-click the Niyojaka folder to try it!';
  }
  if (q.includes('jury') || q.includes('rate') || q.includes('ui')) {
    return 'Jury is a MERN-stack platform I built that automatically analyzes and rates UI designs. Double-click the Jury folder on the desktop to open it!';
  }
  if (q.includes('erp') || q.includes('django') || q.includes('attendance')) {
    return 'My ERP System is a company attendance and internal operations platform built with a React.js frontend and Django backend. Double-click the ERP System folder to explore it!';
  }
  if (q.includes('use') || q.includes('help') || q.includes('how') || q.includes('open')) {
    return 'Hover any folder icon to view its tech stack and summary, or double-click any folder (Rudranex, Rudra-Coder, Niyojaka, Jury, ERP System) to open it in a new tab!';
  }
  return "I'm Mayank! I built Rudranex, Rudra-Coder, Niyojaka, Jury, and the Django ERP System. Ask me about any of them, or add GROQ_API_KEY in .env.local for live Groq AI answers!";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { messages?: ChatMessage[] };
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const cleaned = rawMessages
      .filter(
        (m): m is ChatMessage =>
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-20);

    const lastUserMessage = [...cleaned].reverse().find((m) => m.role === 'user')?.content ?? '';
    const apiKey = process.env.GROQ_API_KEY?.trim();
    const model = process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';

    if (!apiKey || apiKey === 'your_groq_api_key_here') {
      return NextResponse.json({
        reply: buildFallbackReply(lastUserMessage),
        configured: false,
      });
    }

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.45,
        max_tokens: 240,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...cleaned],
      }),
    });

    if (!res.ok) {
      return NextResponse.json({
        reply: buildFallbackReply(lastUserMessage),
        configured: true,
      });
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = data.choices?.[0]?.message?.content?.trim();

    return NextResponse.json({
      reply: reply || buildFallbackReply(lastUserMessage),
      configured: true,
    });
  } catch {
    return NextResponse.json(
      { reply: 'Oops, my CRT signal flickered — try asking again!', configured: false },
      { status: 200 }
    );
  }
}
