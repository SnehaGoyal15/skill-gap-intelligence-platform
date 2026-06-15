import { getCurrentUser } from './authService.js'
import { clone, delay, readStoredValue, writeStoredValue } from './mockStore.js'

const PROFILE_STORAGE_KEY = 'sgip_profile'

function seedProfile() {
  return readStoredValue(PROFILE_STORAGE_KEY, {})
}

export async function getProfile() {
  const currentUserResponse = await getCurrentUser()
  const currentUser = currentUserResponse?.user ?? currentUserResponse?.data ?? null
  const storedProfile = seedProfile()
  const mergedProfile = {
    ...storedProfile,
    ...(currentUser
      ? {
          fullName: currentUser.fullName ?? currentUser.name ?? '',
          email: currentUser.email ?? '',
          role: currentUser.role ?? '',
          enrollmentId: currentUser.enrollmentId ?? '',
          department: currentUser.department ?? '',
        }
      : {}),
  }

  writeStoredValue(PROFILE_STORAGE_KEY, mergedProfile)

  return delay({
    success: true,
    data: clone(mergedProfile),
  })
}

export async function updateProfile(data) {
  const currentProfile = seedProfile()
  const nextProfile = {
    ...currentProfile,
    ...data,
    skills: Array.isArray(data?.skills) ? data.skills : currentProfile.skills ?? [],
  }

  writeStoredValue(PROFILE_STORAGE_KEY, nextProfile)

  return delay({
    success: true,
    data: clone(nextProfile),
  })
}

export async function getDashboardData() {
  return delay({
    success: true,
    data: {
      profile: seedProfile(),
      summary: '',
    },
  })
}
