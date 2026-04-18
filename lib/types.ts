export type Note = {
  id: string
  user_id: string
  title: string
  body: string
  created_at: string
  updated_at: string
}

export type CalendarEvent = {
  id: string
  user_id: string
  title: string
  date: string        // YYYY-MM-DD
  time: string | null // HH:MM
  color: 'blue' | 'green' | 'red' | 'purple' | 'yellow'
  created_at: string
}

export type BusinessItem = {
  id: string
  user_id: string
  title: string
  body: string
  priority: 'high' | 'medium' | 'low'
  created_at: string
  updated_at: string
}

export type Profile = {
  id: string
  full_name: string | null
  avatar_url: string | null
  email: string
}
