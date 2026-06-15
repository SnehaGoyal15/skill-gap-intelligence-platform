import { format } from 'date-fns'

export function formatPrettyDate(date) {
  return format(date, 'EEEE, MMMM do yyyy')
}
