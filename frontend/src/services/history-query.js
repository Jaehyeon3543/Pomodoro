export const historyStatuses = ['IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED'];
export function historyQuery(query) {
  const page = typeof query.page === 'string' && /^[1-9]\d*$/.test(query.page) && Number.isSafeInteger(Number(query.page)) ? Number(query.page) : 1;
  return { page, sort: query.sort === 'oldest' ? 'oldest' : 'newest', status: historyStatuses.includes(query.status) ? query.status : '' };
}
