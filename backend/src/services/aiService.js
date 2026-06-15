import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { PDFParse } from 'pdf-parse'
import OpenAI from 'openai'
import AppError from '../utils/AppError.js'

const AI_REQUEST_VERSION = '2026-06-13.v1'
const AI_TIMEOUT_MS = Math.min(30000, Number.parseInt(process.env.AI_TIMEOUT_MS ?? '30000', 10) || 30000)
const AI_RATE_LIMIT_WINDOW_MS = 60 * 1000
const AI_RATE_LIMIT_MAX_REQUESTS = Math.max(1, Number.parseInt(process.env.AI_RATE_LIMIT_MAX_REQUESTS ?? '12', 10) || 12)
const AI_MAX_INPUT_CHARS = Math.max(1200, Number.parseInt(process.env.AI_MAX_INPUT_CHARS ?? '20000', 10) || 20000)

const REQUEST_LOG = new Map()

const AI_LIMITATIONS = [
  'AI suggestions can be incomplete or outdated.',
  'Human review is required before acting on AI output.',
  'Sensitive personal information is redacted before processing.',
]

const OPENAI_MODEL = process.env.AI_OPENAI_MODEL ?? 'gpt-4o-mini'
const GEMINI_MODEL = process.env.AI_GEMINI_MODEL ?? 'gemini-1.5-flash'
const openaiClient = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  : null

const SKILL_CANONICAL_MAP = new Map(
  [
    ['reactjs', 'React.js'],
    ['react', 'React.js'],
    ['react.js', 'React.js'],
    ['nodejs', 'Node.js'],
    ['node', 'Node.js'],
    ['node.js', 'Node.js'],
    ['expressjs', 'Express.js'],
    ['express', 'Express.js'],
    ['mongodb', 'MongoDB'],
    ['mongo db', 'MongoDB'],
    ['javascript', 'JavaScript'],
    ['js', 'JavaScript'],
    ['typescript', 'TypeScript'],
    ['ts', 'TypeScript'],
    ['html', 'HTML'],
    ['css', 'CSS'],
    ['tailwind', 'Tailwind CSS'],
    ['tailwindcss', 'Tailwind CSS'],
    ['nextjs', 'Next.js'],
    ['next.js', 'Next.js'],
    ['graphql', 'GraphQL'],
    ['rest api', 'REST API'],
    ['rest', 'REST API'],
    ['python', 'Python'],
    ['java', 'Java'],
    ['sql', 'SQL'],
    ['git', 'Git'],
    ['docker', 'Docker'],
    ['aws', 'AWS'],
    ['figma', 'Figma'],
    ['uiux', 'UI/UX'],
    ['ui/ux', 'UI/UX'],
    ['communication', 'Communication'],
    ['leadership', 'Leadership'],
    ['project management', 'Project Management'],
  ].map(([key, value]) => [key, value]),
)

const FALLBACK_SKILLS = [
  'JavaScript',
  'TypeScript',
  'React.js',
  'React Native',
  'Next.js',
  'Node.js',
  'Express.js',
  'NestJS',
  'MongoDB',
  'PostgreSQL',
  'MySQL',
  'Redis',
  'SQL',
  'Python',
  'Java',
  'C++',
  'C',
  'C#',
  'PHP',
  'Ruby',
  'Go',
  'Kotlin',
  'Swift',
  'HTML',
  'CSS',
  'Tailwind CSS',
  'Bootstrap',
  'Sass',
  'jQuery',
  'Angular',
  'Vue.js',
  'Git',
  'Docker',
  'Kubernetes',
  'Terraform',
  'Jenkins',
  'CI/CD',
  'AWS',
  'Azure',
  'GCP',
  'Linux',
  'DevOps',
  'Figma',
  'UI/UX',
  'Excel',
  'Power BI',
  'Tableau',
  'Communication',
  'Leadership',
  'Project Management',
  'Agile',
  'Scrum',
  'REST API',
  'GraphQL',
  'Machine Learning',
  'Data Structures',
  'Algorithms',
]

const RESUME_SKILL_CATALOG = [
  { skillName: 'React.js', proficiencyLevel: 'Intermediate', patterns: [/\breact\.?js\b/i, /\breact\b/i] },
  { skillName: 'Node.js', proficiencyLevel: 'Intermediate', patterns: [/\bnode\.?js\b/i, /\bnode\b/i, /\bexpress\b/i] },
  { skillName: 'JavaScript', proficiencyLevel: 'Intermediate', patterns: [/\bjavascript\b/i, /\bjs\b/i] },
  { skillName: 'TypeScript', proficiencyLevel: 'Intermediate', patterns: [/\btypescript\b/i] },
  { skillName: 'Python', proficiencyLevel: 'Intermediate', patterns: [/\bpython\b/i, /\bdjango\b/i, /\bflask\b/i] },
  { skillName: 'Java', proficiencyLevel: 'Intermediate', patterns: [/\bjava\b/i, /\bspring\b/i] },
  { skillName: 'C++', proficiencyLevel: 'Intermediate', patterns: [/\bc\+\+\b/i, /\bcpp\b/i] },
  { skillName: 'C', proficiencyLevel: 'Beginner', patterns: [/\bc language\b/i, /\bansi c\b/i, /\bembedded c\b/i] },
  { skillName: 'C#', proficiencyLevel: 'Beginner', patterns: [/\bc#\b/i, /\bcsharp\b/i] },
  { skillName: 'PHP', proficiencyLevel: 'Beginner', patterns: [/\bphp\b/i] },
  { skillName: 'Ruby', proficiencyLevel: 'Beginner', patterns: [/\bruby\b/i] },
  { skillName: 'Kotlin', proficiencyLevel: 'Beginner', patterns: [/\bkotlin\b/i] },
  { skillName: 'Swift', proficiencyLevel: 'Beginner', patterns: [/\bswift\b/i] },
  { skillName: 'Android', proficiencyLevel: 'Beginner', patterns: [/\bandroid\b/i] },
  { skillName: 'iOS', proficiencyLevel: 'Beginner', patterns: [/\bios\b/i] },
  { skillName: 'HTML', proficiencyLevel: 'Intermediate', patterns: [/\bhtml\b/i] },
  { skillName: 'CSS', proficiencyLevel: 'Intermediate', patterns: [/\bcss\b/i, /\btailwind(css)?\b/i, /\bbootstrap\b/i] },
  { skillName: 'Tailwind CSS', proficiencyLevel: 'Intermediate', patterns: [/\btailwind(css)?\b/i] },
  { skillName: 'Bootstrap', proficiencyLevel: 'Intermediate', patterns: [/\bbootstrap\b/i] },
  { skillName: 'Angular', proficiencyLevel: 'Intermediate', patterns: [/\bangular\b/i] },
  { skillName: 'Next.js', proficiencyLevel: 'Intermediate', patterns: [/\bnext\.?js\b/i, /\bnext\b/i] },
  { skillName: 'Express.js', proficiencyLevel: 'Intermediate', patterns: [/\bexpress\.?js\b/i, /\bexpress\b/i] },
  { skillName: 'Redux', proficiencyLevel: 'Intermediate', patterns: [/\bredux\b/i] },
  { skillName: 'REST API', proficiencyLevel: 'Intermediate', patterns: [/\brest api\b/i, /\brestful\b/i, /\bapi integration\b/i] },
  { skillName: 'GraphQL', proficiencyLevel: 'Beginner', patterns: [/\bgraphql\b/i] },
  { skillName: 'MongoDB', proficiencyLevel: 'Intermediate', patterns: [/\bmongo(db)?\b/i] },
  { skillName: 'PostgreSQL', proficiencyLevel: 'Intermediate', patterns: [/\bpostgres(ql)?\b/i] },
  { skillName: 'MySQL', proficiencyLevel: 'Intermediate', patterns: [/\bmysql\b/i] },
  { skillName: 'Redis', proficiencyLevel: 'Intermediate', patterns: [/\bredis\b/i] },
  { skillName: 'SQL', proficiencyLevel: 'Intermediate', patterns: [/\bsql\b/i, /\bpostgres(ql)?\b/i, /\bmysql\b/i, /\bsqlite\b/i] },
  { skillName: 'Git', proficiencyLevel: 'Intermediate', patterns: [/\bgit\b/i, /\bgithub\b/i, /\bgitlab\b/i] },
  { skillName: 'Docker', proficiencyLevel: 'Beginner', patterns: [/\bdocker\b/i] },
  { skillName: 'Kubernetes', proficiencyLevel: 'Beginner', patterns: [/\bkubernetes\b/i, /\bk8s\b/i] },
  { skillName: 'Terraform', proficiencyLevel: 'Beginner', patterns: [/\bterraform\b/i] },
  { skillName: 'Jenkins', proficiencyLevel: 'Beginner', patterns: [/\bjenkins\b/i] },
  { skillName: 'CI/CD', proficiencyLevel: 'Beginner', patterns: [/\bci\/?cd\b/i, /\bcontinuous integration\b/i, /\bcontinuous delivery\b/i] },
  { skillName: 'AWS', proficiencyLevel: 'Beginner', patterns: [/\baws\b/i, /\bamazon web services\b/i] },
  { skillName: 'Azure', proficiencyLevel: 'Beginner', patterns: [/\bazure\b/i, /\bmicrosoft azure\b/i] },
  { skillName: 'GCP', proficiencyLevel: 'Beginner', patterns: [/\bgcp\b/i, /\bgoogle cloud( platform)?\b/i] },
  { skillName: 'Linux', proficiencyLevel: 'Intermediate', patterns: [/\blinux\b/i, /\bubuntu\b/i] },
  { skillName: 'Bash', proficiencyLevel: 'Beginner', patterns: [/\bbash\b/i, /\bshell scripting\b/i] },
  { skillName: 'DevOps', proficiencyLevel: 'Beginner', patterns: [/\bdevops\b/i] },
  { skillName: 'Excel', proficiencyLevel: 'Intermediate', patterns: [/\bexcel\b/i] },
  { skillName: 'Power BI', proficiencyLevel: 'Intermediate', patterns: [/\bpower bi\b/i] },
  { skillName: 'Tableau', proficiencyLevel: 'Intermediate', patterns: [/\btableau\b/i] },
  { skillName: 'Data Structures', proficiencyLevel: 'Intermediate', patterns: [/\bdata structures\b/i, /\bdsa\b/i] },
  { skillName: 'Algorithms', proficiencyLevel: 'Intermediate', patterns: [/\balgorithms?\b/i, /\bproblem solving\b/i] },
  { skillName: 'Machine Learning', proficiencyLevel: 'Beginner', patterns: [/\bmachine learning\b/i, /\bml\b/i] },
  { skillName: 'Communication', proficiencyLevel: 'Intermediate', patterns: [/\bcommunication\b/i, /\bcommunicat(?:e|ion)\b/i] },
  { skillName: 'Leadership', proficiencyLevel: 'Intermediate', patterns: [/\bleadership\b/i, /\blead\b/i] },
  { skillName: 'Project Management', proficiencyLevel: 'Intermediate', patterns: [/\bproject management\b/i, /\bagile\b/i, /\bscrum\b/i] },
  { skillName: 'Agile', proficiencyLevel: 'Beginner', patterns: [/\bagile\b/i, /\bkanban\b/i] },
  { skillName: 'Scrum', proficiencyLevel: 'Beginner', patterns: [/\bscrum\b/i] },
  { skillName: 'Figma', proficiencyLevel: 'Beginner', patterns: [/\bfigma\b/i] },
  { skillName: 'UI/UX', proficiencyLevel: 'Beginner', patterns: [/\bui\/?ux\b/i, /\buser experience\b/i, /\buser interface\b/i] },
  { skillName: 'GitHub Actions', proficiencyLevel: 'Beginner', patterns: [/\bgithub actions\b/i] },
  { skillName: 'REST API', proficiencyLevel: 'Intermediate', patterns: [/\brest api\b/i, /\bapi\b/i] },
]

function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9+/.\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeCompact(value) {
  return normalizeText(value).replace(/[\s./-]+/g, '')
}

function normalizeProficiencyLevel(level) {
  const normalized = normalizeText(level)

  if (normalized.includes('advanced') || normalized.includes('expert')) {
    return 'Advanced'
  }

  if (normalized.includes('intermediate') || normalized.includes('mid')) {
    return 'Intermediate'
  }

  if (normalized.includes('beginner') || normalized.includes('basic') || normalized.includes('entry')) {
    return 'Beginner'
  }

  return 'Beginner'
}

function canonicalizeSkillName(skillName) {
  const raw = String(skillName ?? '').trim()
  if (!raw) {
    return ''
  }

  const compact = normalizeCompact(raw)
  if (SKILL_CANONICAL_MAP.has(compact)) {
    return SKILL_CANONICAL_MAP.get(compact)
  }

  const normalized = normalizeText(raw)
  if (SKILL_CANONICAL_MAP.has(normalized)) {
    return SKILL_CANONICAL_MAP.get(normalized)
  }

  if (normalized.endsWith(' js')) {
    const base = normalized.replace(/ js$/, '')
    if (SKILL_CANONICAL_MAP.has(base)) {
      return SKILL_CANONICAL_MAP.get(base)
    }
  }

  return raw
    .replace(/\bjs\b/i, 'JS')
    .replace(/\bapi\b/i, 'API')
    .replace(/\s+/g, ' ')
    .trim()
}

function redactPii(text) {
  return String(text ?? '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/(\+?\d[\d\s().-]{7,}\d)/g, '[redacted-phone]')
    .replace(/\b\d{12}\b/g, '[redacted-id]')
    .replace(/\b(?:0[1-9]|[12]\d|3[01])[\/.-](?:0[1-9]|1[0-2])[\/.-](?:19|20)\d{2}\b/g, '[redacted-date]')
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function round(value) {
  return Math.round(Number(value) || 0)
}

function scoreReadableText(value) {
  const text = String(value ?? '')
  const letters = (text.match(/[A-Za-z]/g) ?? []).length
  const spaces = (text.match(/\s/g) ?? []).length
  return letters + spaces * 0.5
}

function decodePdfLiteralString(value) {
  let result = ''

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]

    if (char !== '\\') {
      result += char
      continue
    }

    const next = value[index + 1]
    if (!next) {
      break
    }

    if (next === '\\' || next === '(' || next === ')') {
      result += next
      index += 1
      continue
    }

    if (next === 'n') {
      result += '\n'
      index += 1
      continue
    }

    if (next === 'r') {
      result += '\r'
      index += 1
      continue
    }

    if (next === 't') {
      result += '\t'
      index += 1
      continue
    }

    if (next === 'b') {
      result += '\b'
      index += 1
      continue
    }

    if (next === 'f') {
      result += '\f'
      index += 1
      continue
    }

    const octalMatch = value.slice(index + 1).match(/^[0-7]{1,3}/)
    if (octalMatch) {
      result += String.fromCharCode(Number.parseInt(octalMatch[0], 8) || 0)
      index += octalMatch[0].length
      continue
    }

    result += next
    index += 1
  }

  return result.trim()
}

function decodePdfHexString(value) {
  const compact = String(value ?? '').replace(/[^0-9a-fA-F]/g, '')
  if (compact.length < 4 || compact.length % 2 !== 0) {
    return ''
  }

  const bytes = Buffer.from(compact, 'hex')
  if (bytes.length === 0) {
    return ''
  }

  const hasBom = bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff
  const content = hasBom ? bytes.slice(2) : bytes

  let utf16be = ''
  for (let index = 0; index + 1 < content.length; index += 2) {
    utf16be += String.fromCharCode((content[index] << 8) | content[index + 1])
  }

  const latin1 = content.toString('latin1')
  const chosen = scoreReadableText(utf16be) >= scoreReadableText(latin1) ? utf16be : latin1
  return chosen.replace(/\u0000/g, '').trim()
}

function extractPdfTextFromBuffer(buffer) {
  const raw = Buffer.isBuffer(buffer) ? buffer.toString('latin1') : String(buffer)
  const textChunks = []

  for (const match of raw.matchAll(/\((?:\\.|[^\\)]){1,}\)/g)) {
    const chunk = decodePdfLiteralString(match[0].slice(1, -1))
    if (chunk) {
      textChunks.push(chunk)
    }
  }

  for (const match of raw.matchAll(/<([0-9A-Fa-f\s]{4,})>/g)) {
    const hexChunk = decodePdfHexString(match[1])
    if (hexChunk) {
      textChunks.push(hexChunk)
    }
  }

  if (textChunks.length === 0) {
    const visibleSequences = raw.match(/[\x09\x0A\x0D\x20-\x7E]{4,}/g) ?? []
    textChunks.push(...visibleSequences)
  }

  return textChunks.join(' ').replace(/\s+/g, ' ').trim()
}

function extractTextWithOcr(buffer) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sgip-resume-'))
  const pdfPath = path.join(tempDir, 'resume.pdf')
  const outputPrefix = path.join(tempDir, 'page')
  const options = { stdio: 'pipe', maxBuffer: 10 * 1024 * 1024 }

  try {
    fs.writeFileSync(pdfPath, buffer)

    execFileSync(
      'gs',
      [
        '-q',
        '-dSAFER',
        '-dBATCH',
        '-dNOPAUSE',
        '-sDEVICE=png16m',
        '-r150',
        '-dFirstPage=1',
        '-dLastPage=2',
        `-sOutputFile=${outputPrefix}-%02d.png`,
        pdfPath,
      ],
      options,
    )

    const imageFiles = fs
      .readdirSync(tempDir)
      .filter((file) => /^page-\d{2}\.png$/i.test(file))
      .sort()

    const ocrChunks = []
    for (const imageFile of imageFiles) {
      const imagePath = path.join(tempDir, imageFile)
      const text = execFileSync('tesseract', [imagePath, 'stdout', '--psm', '6'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        maxBuffer: 10 * 1024 * 1024,
      })

      if (text.trim()) {
        ocrChunks.push(text.trim())
      }
    }

    return ocrChunks.join(' ').replace(/\s+/g, ' ').trim()
  } catch (_error) {
    return ''
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true })
  }
}

function stripCodeFence(value) {
  const text = String(value ?? '').trim()
  if (!text) {
    return ''
  }

  return text
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim()
}

function extractJsonCandidate(text) {
  const stripped = stripCodeFence(text)
  if (!stripped) {
    return ''
  }

  const firstBrace = stripped.indexOf('{')
  const firstBracket = stripped.indexOf('[')
  const start = firstBrace === -1 ? firstBracket : firstBracket === -1 ? firstBrace : Math.min(firstBrace, firstBracket)
  const endBrace = stripped.lastIndexOf('}')
  const endBracket = stripped.lastIndexOf(']')
  const end = Math.max(endBrace, endBracket)

  if (start === -1 || end === -1 || end <= start) {
    return stripped
  }

  return stripped.slice(start, end + 1)
}

function safeJsonParse(text) {
  const candidate = extractJsonCandidate(text)
  if (!candidate) {
    return null
  }

  try {
    return JSON.parse(candidate)
  } catch (_error) {
    return null
  }
}

function getProviderConfig() {
  const provider = String(process.env.AI_PROVIDER ?? '').trim().toLowerCase()
  const openaiKey = String(process.env.OPENAI_API_KEY ?? '').trim()
  const geminiKey = String(process.env.GEMINI_API_KEY ?? '').trim()

  if (provider === 'openai' || (!provider && openaiKey)) {
    return {
      provider: 'openai',
      model: OPENAI_MODEL,
      apiKey: openaiKey,
      endpoint: 'https://api.openai.com/v1/chat/completions',
    }
  }

  if (provider === 'gemini' || (!provider && geminiKey)) {
    return {
      provider: 'gemini',
      model: GEMINI_MODEL,
      apiKey: geminiKey,
      endpoint: `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    }
  }

  return {
    provider: 'deterministic',
    model: 'deterministic-fallback',
    apiKey: '',
    endpoint: '',
  }
}

function getRequestBucket(userId, action) {
  return `${String(userId ?? 'anonymous')}:${String(action ?? 'default')}`
}

function enforceRateLimit(userId, action) {
  const bucket = getRequestBucket(userId, action)
  const now = Date.now()
  const history = REQUEST_LOG.get(bucket) ?? []
  const recent = history.filter((timestamp) => now - timestamp < AI_RATE_LIMIT_WINDOW_MS)

  if (recent.length >= AI_RATE_LIMIT_MAX_REQUESTS) {
    throw new AppError('AI rate limit exceeded. Please try again later.', 429)
  }

  recent.push(now)
  REQUEST_LOG.set(bucket, recent)
}

function ensurePermission(user, action) {
  if (!user?._id) {
    throw new AppError('Authentication is required for AI processing.', 401)
  }

  if (user.status && String(user.status).toLowerCase() !== 'active') {
    throw new AppError('Your account cannot use AI processing right now.', 403)
  }

  enforceRateLimit(user._id, action)
}

function buildPrompt({ task, context, constraints, outputSchema, input }) {
  return [
    `Prompt-Version: ${AI_REQUEST_VERSION}`,
    `Task: ${task}`,
    `Context: ${context}`,
    `Constraints: ${constraints.join(' ')}`,
    `Output Schema: ${JSON.stringify(outputSchema)}`,
    `Input: ${input}`,
  ].join('\n')
}

async function callProvider({ providerConfig, prompt, maxTokens = 1200 }) {
  if (providerConfig.provider === 'deterministic' || !providerConfig.apiKey) {
    return { text: '', confidence: 0, provider: 'deterministic', model: providerConfig.model, fallbackUsed: true }
  }

  const controller = new AbortController()
  const timeoutHandle = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)

  try {
    if (providerConfig.provider === 'openai') {
      const response = await fetch(providerConfig.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${providerConfig.apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: providerConfig.model,
          temperature: 0.2,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: 'You return only valid JSON matching the requested schema.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
      })

      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? 'OpenAI request failed.')
      }

      return {
        text: payload?.choices?.[0]?.message?.content ?? '',
        confidence: 0.82,
        provider: 'openai',
        model: providerConfig.model,
        fallbackUsed: false,
      }
    }

    const response = await fetch(`${providerConfig.endpoint}?key=${encodeURIComponent(providerConfig.apiKey)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: maxTokens,
          responseMimeType: 'application/json',
        },
      }),
    })

    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      throw new Error(payload?.error?.message ?? 'Gemini request failed.')
    }

    return {
      text:
        payload?.candidates?.[0]?.content?.parts
          ?.map((part) => part?.text ?? '')
          .join('') ?? '',
      confidence: 0.8,
      provider: 'gemini',
      model: providerConfig.model,
      fallbackUsed: false,
    }
  } finally {
    clearTimeout(timeoutHandle)
  }
}

function normalizeSkillsArray(items = []) {
  const seen = new Set()

  return items
    .map((item) => {
      const skillName = canonicalizeSkillName(item?.skillName ?? item?.skill ?? '')
      if (!skillName) {
        return null
      }

      const proficiencyLevel = normalizeProficiencyLevel(item?.proficiencyLevel ?? item?.level ?? 'Beginner')
      const evidence = String(item?.evidence ?? item?.reason ?? '').trim()
      const confidence = clamp(Number(item?.confidence ?? 72), 0, 100)
      const key = normalizeCompact(skillName)

      if (seen.has(key)) {
        return null
      }

      seen.add(key)

      return {
        skillName,
        proficiencyLevel,
        evidence,
        confidence,
      }
    })
    .filter(Boolean)
}

function detectSkillEvidence(text, skillName) {
  const normalized = normalizeText(text)
  const compact = normalizeCompact(skillName)
  const aliases = [skillName, compact]

  if (compact === 'reactjs') {
    aliases.push('react', 'react.js', 'react js')
  }
  if (compact === 'nodejs') {
    aliases.push('node', 'node.js', 'node js')
  }

  const found = aliases.some((alias) => normalized.includes(normalizeText(alias)) || normalized.includes(normalizeCompact(alias)))
  if (!found) {
    return null
  }

  const snippetMatch = String(text ?? '').match(new RegExp(`.{0,40}${skillName}.{0,80}`, 'i'))
  return snippetMatch ? snippetMatch[0].replace(/\s+/g, ' ').trim() : `Mentioned in resume near ${skillName}.`
}

function inferProficiency(text, skillName) {
  const lower = String(text ?? '').toLowerCase()
  const skill = normalizeText(skillName)
  const aroundSkill = lower.includes(skill) ? lower.slice(Math.max(0, lower.indexOf(skill) - 160), lower.indexOf(skill) + 240) : lower

  if (/advanced|expert|lead|architect|senior|production/.test(aroundSkill)) {
    return 'Advanced'
  }

  if (/intermediate|worked with|built|deployed|maintained|implemented/.test(aroundSkill)) {
    return 'Intermediate'
  }

  return 'Beginner'
}

function deterministicResumeExtraction(resumeText) {
  const text = String(resumeText ?? '')
  const normalized = normalizeText(text)
  const results = []

  for (const skill of FALLBACK_SKILLS) {
    const evidence = detectSkillEvidence(text, skill)
    if (!evidence && !normalized.includes(normalizeText(skill)) && !normalized.includes(normalizeCompact(skill))) {
      continue
    }

    results.push({
      skillName: skill,
      proficiencyLevel: inferProficiency(text, skill),
      evidence: evidence ?? `Detected from resume mentions of ${skill}.`,
      confidence: evidence ? 74 : 62,
    })
  }

  return normalizeSkillsArray(results)
}

function deterministicJobDescriptionParsing(jdText) {
  const text = String(jdText ?? '')
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)

  const title = lines.find((line) => line.length <= 90 && /engineer|developer|analyst|designer|manager|specialist|intern|associate/i.test(line)) ?? lines[0] ?? 'Unknown Role'
  const departmentMatch = text.match(/(?:department|team|division)[:\-\s]+([A-Za-z &/.-]{2,60})/i)
  const department = departmentMatch?.[1]?.trim() ?? 'General'

  const requiredSkills = normalizeSkillsArray(
    FALLBACK_SKILLS.filter((skill) => {
      const normalizedSkill = normalizeText(skill)
      return normalizeText(text).includes(normalizedSkill) || normalizeCompact(text).includes(normalizeCompact(skill))
    }).slice(0, 12).map((skill) => ({
      skillName: skill,
      proficiencyLevel: /senior|advanced|expert/i.test(text) ? 'Advanced' : /intermediate|experience/i.test(text) ? 'Intermediate' : 'Beginner',
      evidence: `Detected from job description mentions of ${skill}.`,
      confidence: 68,
    })),
  )

  return {
    title,
    department,
    requiredSkills,
  }
}

function deterministicRoadmapRecommendations(missingSkills = [], { interests = '' } = {}) {
  const interestsText = String(interests ?? '').trim()

  return missingSkills.slice(0, 8).flatMap((skill, index) => {
    const skillName = canonicalizeSkillName(skill?.skillName ?? skill?.skill ?? '')
    if (!skillName) {
      return []
    }

    const resourceTitle = `Learn ${skillName}`
    const projectTitle = `Build a ${skillName} practice project`

    return [
      {
        type: 'resource',
        skillName,
        title: resourceTitle,
        description: `Focus on the minimum required level for ${skillName}. If possible, tie the practice to ${interestsText || 'your current coursework'} .`,
        url: '',
        confidence: clamp(80 - index * 4, 40, 92),
      },
      {
        type: 'project',
        skillName,
        title: projectTitle,
        description: `Create a small portfolio project that demonstrates ${skillName} in a real use case.`,
        url: '',
        confidence: clamp(76 - index * 4, 40, 90),
      },
    ]
  })
}

function deterministicProjectRecommendations(skills = [], interests = '') {
  const skillNames = normalizeSkillsArray(
    skills.map((skill) => ({
      skillName: skill?.skillName ?? skill?.skill ?? skill,
      proficiencyLevel: skill?.proficiencyLevel ?? 'Beginner',
      evidence: '',
      confidence: 60,
    })),
  ).map((skill) => skill.skillName)

  const focus = String(interests ?? '').trim() || 'career growth'

  return skillNames.slice(0, 6).map((skillName, index) => ({
    type: 'project',
    skillName,
    title: `${skillName} project for ${focus}`,
    description: `Build a project that combines ${skillName} with ${focus}.`,
    url: '',
    confidence: clamp(82 - index * 5, 45, 95),
  }))
}

function validateSkillExtractionResponse(payload) {
  const rawSkills = Array.isArray(payload) ? payload : payload?.skills ?? payload?.data ?? []
  return normalizeSkillsArray(rawSkills).slice(0, 20)
}

function validateJobDescriptionResponse(payload) {
  const source = payload ?? {}
  const title = String(source.title ?? source.roleTitle ?? '').trim() || 'Unknown Role'
  const department = String(source.department ?? '').trim() || 'General'
  const requiredSkills = validateSkillExtractionResponse(source.requiredSkills ?? [])
  return { title, department, requiredSkills }
}

function validateSkillNormalizationResponse(payload, inputSkillName) {
  const normalizedSkillName = canonicalizeSkillName(payload?.normalizedSkillName ?? payload?.skillName ?? inputSkillName)
  return {
    inputSkillName: String(inputSkillName ?? '').trim(),
    normalizedSkillName,
    confidence: clamp(Number(payload?.confidence ?? 80), 0, 100),
  }
}

function validateRecommendationItems(payload) {
  const source = Array.isArray(payload) ? payload : payload?.recommendations ?? payload?.projects ?? []
  return source
    .map((item) => {
      if (typeof item === 'string') {
        const title = item.trim()
        if (!title) {
          return null
        }

        return {
          type: 'resource',
          skillName: '',
          title,
          description: title,
          url: '',
          confidence: 70,
        }
      }

      const skillName = canonicalizeSkillName(item?.skillName ?? item?.skill ?? '')
      const title = String(item?.title ?? item?.name ?? '').trim()
      const description = String(item?.description ?? '').trim() || title
      if (!title && !skillName) {
        return null
      }

      return {
        type: String(item?.type ?? 'resource').trim() || 'resource',
        skillName,
        title: title || `Learn ${skillName}`,
        description,
        url: String(item?.url ?? item?.link ?? '').trim(),
        confidence: clamp(Number(item?.confidence ?? 70), 0, 100),
      }
    })
    .filter(Boolean)
    .slice(0, 12)
}

function normalizeBase64Input(fileBase64) {
  return String(fileBase64 ?? '').trim().replace(/^data:[^;]+;base64,/, '')
}

async function decodeResumeBuffer(fileBase64, mimeType) {
  const cleanBase64 = normalizeBase64Input(fileBase64)
  const buffer = Buffer.from(cleanBase64, 'base64')
  const normalizedMimeType = String(mimeType ?? '').trim().toLowerCase()

  if (normalizedMimeType.startsWith('text/')) {
    return buffer.toString('utf8').trim()
  }

  if (normalizedMimeType.includes('pdf') || !normalizedMimeType) {
    return extractTextFromPdfBuffer(buffer)
  }

  return buffer.toString('utf8').trim()
}

function fallbackExtraction(text) {
  const foundSkills = scanResumeSkills(text).map((skill) => ({
    ...skill,
    confidence: 45,
    evidence: 'Detected keyword in resume.',
  }))

  return {
    skills: foundSkills,
    wasFallbackUsed: true,
    confidence: foundSkills.length > 0 ? 45 : 0,
    modelUsed: 'fallback-keyword-scanner',
  }
}

function scanResumeSkills(text) {
  const foundSkills = []
  const normalizedText = String(text ?? '')
  const lines = normalizedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  const sectionRegex = /^(technical\s+skills?|skills?|core\s+competencies?|technical\s+expertise|tech\s+stack|technologies|languages|developer\s+tools)\s*[:\-]?\s*(.*)$/i
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const sectionMatch = line.match(sectionRegex)
    if (!sectionMatch) {
      continue
    }

    const sectionParts = [sectionMatch[2]]
    for (let nextIndex = index + 1; nextIndex < Math.min(lines.length, index + 10); nextIndex += 1) {
      const nextLine = lines[nextIndex]
      if (/^[A-Z][a-z\s]{2,30}:$/.test(nextLine) || /^(experience|education|projects|certifications|summary|objective)\b/i.test(nextLine)) {
        break
      }
      sectionParts.push(nextLine)
    }

    const combinedSection = sectionParts.join(' ')
    const sectionTokens = combinedSection
      .split(/[,|/•·;]+|\band\b|\b&\b|\s{2,}/i)
      .map((token) => token.replace(/[()\[\]{}]/g, '').trim())
      .filter((token) => token.length > 1)

    for (const token of sectionTokens) {
      const matchedEntry = RESUME_SKILL_CATALOG.find((entry) =>
        entry.patterns.some((pattern) => pattern.test(token)),
      )

      if (matchedEntry) {
        foundSkills.push({
          skillName: matchedEntry.skillName,
          proficiencyLevel: matchedEntry.proficiencyLevel,
          evidence: `Detected from skills section mentioning ${matchedEntry.skillName}.`,
        })
      }
    }
  }

  const textTokens = normalizedText
    .split(/[,;|•·\/\n]+/)
    .map((token) => token.trim().replace(/[()\[\]{}]/g, ''))
    .filter((token) => token.length > 1 && token.length <= 80)

  for (const token of textTokens) {
    const matchedEntry = RESUME_SKILL_CATALOG.find((entry) =>
      entry.patterns.some((pattern) => pattern.test(token)),
    )

    if (matchedEntry) {
      foundSkills.push({
        skillName: matchedEntry.skillName,
        proficiencyLevel: matchedEntry.proficiencyLevel,
        evidence: `Detected mention of ${matchedEntry.skillName} in resume text.`,
      })
    }
  }

  return normalizeSkillsArray(foundSkills)
}

function mergeResumeSkillSets(primarySkills = [], secondarySkills = []) {
  const merged = new Map()

  for (const skill of [...primarySkills, ...secondarySkills]) {
    const key = normalizeCompact(skill?.skillName ?? '')
    if (!key) {
      continue
    }

    const current = merged.get(key)
    if (!current) {
      merged.set(key, skill)
      continue
    }

    const currentConfidence = Number(current.confidence) || 0
    const nextConfidence = Number(skill.confidence) || 0
    if (nextConfidence > currentConfidence) {
      merged.set(key, skill)
    }
  }

  return Array.from(merged.values())
}

function normalizeOpenAiResumeSkills(payload) {
  const source = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.skills)
      ? payload.skills
      : Array.isArray(payload?.data)
        ? payload.data
        : []

  return normalizeSkillsArray(
    source.map((item) => ({
      skillName: item?.name ?? item?.skillName ?? item?.skill ?? '',
      proficiencyLevel: item?.proficiency ?? item?.proficiencyLevel ?? item?.level ?? 'Beginner',
      evidence: item?.reason ?? item?.evidence ?? '',
      confidence: item?.confidence ?? 92,
    })),
  )
}

async function callOpenAIResumeExtraction(resumeText, fileName = '') {
  if (!openaiClient) {
    return null
  }

  const response = await openaiClient.chat.completions.create({
    model: OPENAI_MODEL,
    messages: [
      {
        role: 'system',
        content:
          'You are a high-accuracy resume parser. Extract every relevant skill, tool, framework, language, platform, and soft skill from the resume text. Return only valid JSON.',
      },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: [
              'Extract all technical and soft skills from this resume, including tools, frameworks, languages, cloud platforms, databases, and methodologies.',
              'For each skill, determine proficiency level (Beginner/Intermediate/Advanced) based on context.',
              'Return only valid JSON in this shape: {"skills":[{"name":"React.js","proficiency":"Intermediate","reason":"Built 3 projects mentioned in experience section"}]}',
              'Include every unique skill mentioned in the resume text. Do not omit skills just because they are mentioned once. Do not include duplicate entries.',
              'If proficiency is not obvious, use Beginner.',
              fileName ? `Resume file name: ${fileName}` : '',
              `Resume text:\n${resumeText}`,
            ]
              .filter(Boolean)
              .join('\n\n'),
          },
        ],
      },
    ],
    max_tokens: 2000,
    response_format: { type: 'json_object' },
  })

  const content = response?.choices?.[0]?.message?.content ?? ''
  if (!content) {
    throw new Error('OpenAI returned an empty response.')
  }

  const parsed = JSON.parse(content)
  const skills = normalizeOpenAiResumeSkills(parsed)

  return {
    skills,
    wasFallbackUsed: false,
    confidence: 92,
    modelUsed: OPENAI_MODEL,
  }
}

async function runAiTask({ user, action, task, context, input, outputSchema, maxTokens, validator, fallback, confidenceFloor = 55 }) {
  ensurePermission(user, action)

  const sanitizedInput = redactPii(input)
  if (sanitizedInput.length > AI_MAX_INPUT_CHARS) {
    throw new AppError('Input is too large for AI processing. Please shorten the content and try again.', 413)
  }

  const providerConfig = getProviderConfig()
  const prompt = buildPrompt({
    task,
    context,
    constraints: [
      'Return only valid JSON.',
      'Do not include markdown or commentary.',
      'Follow the output schema exactly.',
      'If data is missing, use empty strings or empty arrays rather than inventing facts.',
    ],
    outputSchema,
    input: sanitizedInput,
  })

  try {
    const aiResponse = await callProvider({ providerConfig, prompt, maxTokens })
    if (providerConfig.provider === 'deterministic') {
      const fallbackResult = fallback()
      return {
        data: fallbackResult,
        aiMetadata: {
          provider: 'deterministic',
          model: providerConfig.model,
          requestVersion: AI_REQUEST_VERSION,
          timestamp: new Date().toISOString(),
          confidence: confidenceFloor,
          fallbackUsed: true,
          limitations: AI_LIMITATIONS,
        },
      }
    }

    const parsed = safeJsonParse(aiResponse.text)
    if (!parsed) {
      throw new AppError('AI returned malformed JSON.', 502)
    }

    const validated = validator(parsed)
    return {
      data: validated,
      aiMetadata: {
        provider: aiResponse.provider,
        model: aiResponse.model,
        requestVersion: AI_REQUEST_VERSION,
        timestamp: new Date().toISOString(),
        confidence: clamp(round(aiResponse.confidence * 100), confidenceFloor, 100),
        fallbackUsed: false,
        limitations: AI_LIMITATIONS,
      },
    }
  } catch (_error) {
    const fallbackResult = fallback()
    return {
      data: fallbackResult,
      aiMetadata: {
        provider: 'deterministic',
        model: providerConfig.model,
        requestVersion: AI_REQUEST_VERSION,
        timestamp: new Date().toISOString(),
        confidence: confidenceFloor,
        fallbackUsed: true,
        limitations: AI_LIMITATIONS,
      },
    }
  }
}

export async function extractSkillsFromResume(fileBase64, fileName = '', mimeType = '') {
  const decodedText = await decodeResumeBuffer(fileBase64, mimeType)

  if (!decodedText) {
    throw new AppError('Unable to read text from the uploaded resume.', 400)
  }

  const sanitizedText = redactPii(decodedText)
  const deterministicSkills = scanResumeSkills(sanitizedText)

  try {
    const openAiResult = await callOpenAIResumeExtraction(sanitizedText, fileName)

    if (openAiResult?.skills?.length) {
      const mergedSkills = mergeResumeSkillSets(openAiResult.skills, deterministicSkills)
      return {
        ...openAiResult,
        skills: mergedSkills,
        confidence: clamp(Math.max(...mergedSkills.map((item) => Number(item.confidence) || 0), openAiResult.confidence), 0, 100),
        limitations: AI_LIMITATIONS,
      }
    }
  } catch (error) {
    console.error('OpenAI extraction failed:', error)
  }

  const fallbackSkills = deterministicSkills.length > 0 ? deterministicSkills : fallbackExtraction(sanitizedText).skills
  return {
    skills: fallbackSkills,
    wasFallbackUsed: true,
    confidence: fallbackSkills.length > 0 ? 55 : 0,
    modelUsed: 'fallback-keyword-scanner',
    limitations: AI_LIMITATIONS,
  }
}

export async function resumeSkillExtraction(resumeText, options = {}) {
  const text = String(resumeText ?? '').trim()
  const fallback = () => deterministicResumeExtraction(text)

  const { data, aiMetadata } = await runAiTask({
    user: options.user,
    action: 'resumeSkillExtraction',
    task: 'Extract skills with proficiency levels from this resume.',
    context: 'A student uploaded a resume for skill extraction.',
    input: text,
    outputSchema: [{ skillName: 'string', proficiencyLevel: 'Beginner|Intermediate|Advanced', evidence: 'string', confidence: 'number' }],
    maxTokens: 1200,
    validator: validateSkillExtractionResponse,
    fallback,
    confidenceFloor: 58,
  })

  return {
    skills: data,
    confidence: data.length > 0 ? clamp(Math.max(...data.map((item) => Number(item.confidence) || 0), aiMetadata.confidence), 0, 100) : aiMetadata.confidence,
    aiMetadata,
    limitations: AI_LIMITATIONS,
  }
}

export async function jobDescriptionParsing(jdText, options = {}) {
  const text = String(jdText ?? '').trim()
  const fallback = () => deterministicJobDescriptionParsing(text)

  const { data, aiMetadata } = await runAiTask({
    user: options.user,
    action: 'jobDescriptionParsing',
    task: 'Extract the role title, department, and required skills from this job description.',
    context: 'The input is a job description from a placement workflow.',
    input: text,
    outputSchema: {
      title: 'string',
      department: 'string',
      requiredSkills: [{ skillName: 'string', proficiencyLevel: 'Beginner|Intermediate|Advanced', confidence: 'number' }],
    },
    maxTokens: 1200,
    validator: validateJobDescriptionResponse,
    fallback,
    confidenceFloor: 60,
  })

  return {
    ...data,
    confidence: aiMetadata.confidence,
    aiMetadata,
    limitations: AI_LIMITATIONS,
  }
}

export async function skillNormalization(skillName, options = {}) {
  const text = String(skillName ?? '').trim()
  const fallback = () => validateSkillNormalizationResponse({ normalizedSkillName: canonicalizeSkillName(text), confidence: 85 }, text)

  const { data, aiMetadata } = await runAiTask({
    user: options.user,
    action: 'skillNormalization',
    task: 'Normalize the skill name to a canonical standard form.',
    context: 'The user is normalizing a skill label for database consistency.',
    input: text,
    outputSchema: {
      inputSkillName: 'string',
      normalizedSkillName: 'string',
      confidence: 'number',
    },
    maxTokens: 300,
    validator: (payload) => validateSkillNormalizationResponse(payload, text),
    fallback,
    confidenceFloor: 70,
  })

  return {
    ...data,
    aiMetadata,
    limitations: AI_LIMITATIONS,
  }
}

export async function roadmapRecommendation(missingSkills = [], options = {}) {
  const skills = Array.isArray(missingSkills) ? missingSkills : []
  const interests = options.interests ?? ''
  const fallback = () => deterministicRoadmapRecommendations(skills, { interests })

  const { data, aiMetadata } = await runAiTask({
    user: options.user,
    action: 'roadmapRecommendation',
    task: 'Generate learning resources and projects for the missing skills.',
    context: 'A deterministic gap analysis produced the list of missing skills.',
    input: JSON.stringify({ missingSkills: skills, interests }),
    outputSchema: [{ type: 'resource|project', skillName: 'string', title: 'string', description: 'string', url: 'string', confidence: 'number' }],
    maxTokens: 1500,
    validator: validateRecommendationItems,
    fallback,
    confidenceFloor: 60,
  })

  return {
    recommendations: data,
    aiMetadata,
    limitations: AI_LIMITATIONS,
  }
}

export async function projectRecommendation(skills = [], interests = '', options = {}) {
  const normalizedSkills = Array.isArray(skills) ? skills : []
  const fallback = () => deterministicProjectRecommendations(normalizedSkills, interests)

  const { data, aiMetadata } = await runAiTask({
    user: options.user,
    action: 'projectRecommendation',
    task: 'Suggest practical projects based on current skills and interests.',
    context: 'The output should help a student build portfolio projects.',
    input: JSON.stringify({ skills: normalizedSkills, interests }),
    outputSchema: [{ type: 'project', skillName: 'string', title: 'string', description: 'string', url: 'string', confidence: 'number' }],
    maxTokens: 1200,
    validator: validateRecommendationItems,
    fallback,
    confidenceFloor: 60,
  })

  return {
    projects: data,
    aiMetadata,
    limitations: AI_LIMITATIONS,
  }
}

export async function extractTextFromPdfBuffer(buffer) {
  if (!buffer) {
    return ''
  }

  let pdfParseText = ''

  try {
    const parser = new PDFParse({ data: buffer })
    const parsed = await parser.getText()
    pdfParseText = String(parsed?.text ?? '').trim()
  } catch (_error) {
    pdfParseText = ''
  }

  const directText = extractPdfTextFromBuffer(buffer)
  const directScore = scoreReadableText(directText)
  const pdfParseScore = scoreReadableText(pdfParseText)

  if (pdfParseText.length >= 50 && pdfParseScore >= directScore) {
    return pdfParseText
  }

  if (directText.length >= 200 && directScore >= 80) {
    return directText
  }

  const ocrText = extractTextWithOcr(buffer)
  const ocrScore = scoreReadableText(ocrText)

  if (pdfParseText.length > 0 && pdfParseScore >= ocrScore && pdfParseScore >= directScore) {
    return pdfParseText
  }

  if (ocrScore > directScore) {
    return ocrText
  }

  if (ocrText.length > directText.length * 1.5) {
    return ocrText
  }

  return directText
}

export { AI_REQUEST_VERSION, AI_LIMITATIONS, canonicalizeSkillName, normalizeProficiencyLevel, redactPii }
