import { creatorsApi } from '@/lib/api/creators';

export async function fetchUserCreatorsPage(options = {}) {
  const {
    page = 1,
    limit = 20,
    signal,
  } = options

  const data = await creatorsApi.list({ page, limit }, { signal })
  const creators = Array.isArray(data) ? data : (data.creators || [])
  const pagination = data?.pagination || {
    page,
    limit,
    total: creators.length,
    totalPages: creators.length > 0 ? 1 : 0,
    hasMore: false,
  }

  return { creators, pagination }
}

export async function fetchAllUserCreators(options = {}) {
  const {
    signal,
    limit = 100,
  } = options

  let page = 1
  let allCreators = []
  let pagination = {
    page: 1,
    limit,
    total: 0,
    totalPages: 0,
    hasMore: false,
  }

  while (true) {
    const result = await fetchUserCreatorsPage({
      page,
      limit,
      signal,
    })

    allCreators = [...allCreators, ...result.creators]
    pagination = result.pagination

    if (!result.pagination?.hasMore) {
      break
    }

    page += 1
  }

  return {
    creators: allCreators,
    pagination,
  }
}
