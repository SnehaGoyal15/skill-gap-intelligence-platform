import { randomUUID } from 'node:crypto'

const CATEGORY_RULES = [
  { category: 'frontend', keywords: ['react', 'tailwind', 'css', 'ui', 'ux', 'frontend', 'javascript', 'typescript'] },
  { category: 'backend', keywords: ['node', 'express', 'api', 'backend', 'auth', 'authentication', 'mongodb', 'sql'] },
  { category: 'data', keywords: ['data', 'excel', 'statistics', 'analysis', 'visualization', 'analytics', 'power bi'] },
  { category: 'cloud', keywords: ['docker', 'linux', 'devops', 'cloud', 'cicd', 'kubernetes'] },
  { category: 'product', keywords: ['communication', 'leadership', 'product', 'research', 'testing', 'wireframing'] },
]

function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
}

function getCategory(skillName) {
  const normalizedName = normalizeText(skillName)
  const matchedRule = CATEGORY_RULES.find((rule) => rule.keywords.some((keyword) => normalizedName.includes(keyword)))
  return matchedRule?.category ?? 'general'
}

function getUniqueCategories(groupedSkills) {
  return Object.keys(groupedSkills)
}

function buildTask(skill, action) {
  return {
    id: randomUUID(),
    title: action,
    completed: false,
    skill,
  }
}

function buildMilestoneTitle(weekNumber, categories, skills) {
  const focus = categories.length === 1 ? categories[0] : categories.slice(0, 2).join(' and ')
  if (skills.length === 1) {
    return `Week ${weekNumber}: Master ${skills[0]}`
  }

  return `Week ${weekNumber}: Build ${focus} fundamentals`
}

function buildMilestoneDescription(categories, skills) {
  const categoryLabel = categories.length ? categories.join(', ') : 'general'
  return `Focus on ${skills.join(', ')} across the ${categoryLabel} track and convert practice into verified progress.`
}

function chunkSkillsForWeeks(groupedSkills, totalWeeks) {
  const buckets = getUniqueCategories(groupedSkills).map((category) => ({
    category,
    skills: groupedSkills[category],
  }))

  const milestones = Array.from({ length: totalWeeks }, (_, index) => ({
    week: index + 1,
    categories: [],
    skills: [],
  }))

  buckets.forEach((bucket, index) => {
    const targetIndex = index % totalWeeks
    milestones[targetIndex].categories.push(bucket.category)
    milestones[targetIndex].skills.push(...bucket.skills)
  })

  return milestones.map((milestone) => {
    if (!milestone.skills.length) {
      return milestone
    }

    return milestone
  })
}

function buildFollowUpTasks(skillList) {
  return skillList.flatMap((skill) => [
    buildTask(skill, `Learn ${skill} fundamentals`),
    buildTask(skill, `Complete one practical exercise for ${skill}`),
    buildTask(skill, `Attach evidence and request review for ${skill}`),
  ])
}

function buildReinforcementTasks(categoryLabel) {
  return [
    {
      id: randomUUID(),
      title: `Review ${categoryLabel} concepts`,
      completed: false,
    },
    {
      id: randomUUID(),
      title: `Create a small ${categoryLabel} project`,
      completed: false,
    },
    {
      id: randomUUID(),
      title: `Collect evidence and mentor feedback`,
      completed: false,
    },
  ]
}

export function generateRoadmapFromGapAnalysis(gapAnalysis) {
  const missingSkills = Array.isArray(gapAnalysis?.missingSkills) ? gapAnalysis.missingSkills : []
  const groupedSkills = missingSkills.reduce((acc, skill) => {
    const category = getCategory(skill.skill)
    acc[category] = acc[category] ?? []
    acc[category].push(skill.skill)
    return acc
  }, {})

  const uniqueCategoryCount = Math.max(1, getUniqueCategories(groupedSkills).length)
  const totalWeeks = Math.min(12, Math.max(4, uniqueCategoryCount, Math.ceil(missingSkills.length / 2)))
  const startDate = new Date()
  const weekPlans = chunkSkillsForWeeks(groupedSkills, totalWeeks)

  const milestones = weekPlans.map((plan, index) => {
    const deadline = new Date(startDate)
    deadline.setDate(deadline.getDate() + (index + 1) * 7)

    const firstCategory = plan.categories[0] ?? 'general'
    const skillList = plan.skills.length ? plan.skills : [`${firstCategory} fundamentals`]
    const title = buildMilestoneTitle(index + 1, plan.categories.length ? plan.categories : [firstCategory], skillList)
    const description = plan.skills.length
      ? buildMilestoneDescription(plan.categories.length ? plan.categories : [firstCategory], skillList)
      : `Spend this week reinforcing ${firstCategory} fundamentals and capturing evidence.`

    return {
      id: randomUUID(),
      title,
      description,
      category: plan.categories[0] ?? 'general',
      skills: plan.skills,
      tasks: plan.skills.length ? buildFollowUpTasks(plan.skills) : buildReinforcementTasks(firstCategory),
      deadline: deadline.toISOString(),
      completed: false,
    }
  })

  return {
    milestones,
    overallProgress: 0,
    startedAt: startDate.toISOString(),
    completedAt: null,
  }
}

export function computeRoadmapProgress(milestones = []) {
  if (!milestones.length) {
    return 0
  }

  const totalTasks = milestones.reduce((sum, milestone) => sum + (milestone.tasks?.length ?? 0), 0)
  const completedTasks = milestones.reduce(
    (sum, milestone) => sum + (milestone.tasks ?? []).filter((task) => task.completed).length,
    0,
  )

  return Math.round((completedTasks / Math.max(totalTasks, 1)) * 100)
}
