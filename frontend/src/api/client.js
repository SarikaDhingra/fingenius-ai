import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const client = axios.create({ baseURL: API_URL })

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('fingenius_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('fingenius_token')
      localStorage.removeItem('fingenius_user')
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export default client

export const api = {
  // auth
  signup: (data) => client.post('/auth/signup', data),
  login: (email, password) => {
    const form = new URLSearchParams()
    form.append('username', email)
    form.append('password', password)
    return client.post('/auth/login', form, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
  },
  me: () => client.get('/auth/me'),
  updateMe: (data) => client.patch('/auth/me', data),

  // dashboard
  dashboardSummary: () => client.get('/dashboard/summary'),

  // transactions
  listTransactions: (params) => client.get('/transactions', { params }),
  createTransaction: (data) => client.post('/transactions', data),
  updateTransaction: (id, data) => client.patch(`/transactions/${id}`, data),
  deleteTransaction: (id) => client.delete(`/transactions/${id}`),
  categorizePreview: (merchant, description) =>
    client.post('/transactions/categorize-preview', null, { params: { merchant, description } }),
  uploadCsv: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return client.post('/transactions/upload-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  // budgets & goals
  listBudgets: (month) => client.get('/budgets', { params: { month } }),
  createBudget: (data) => client.post('/budgets', data),
  deleteBudget: (id) => client.delete(`/budgets/${id}`),
  listGoals: () => client.get('/goals'),
  createGoal: (data) => client.post('/goals', data),
  contributeGoal: (id, amount) => client.post(`/goals/${id}/contribute`, { amount }),
  deleteGoal: (id) => client.delete(`/goals/${id}`),

  // predictions
  predictSpending: (horizonDays = 30) => client.get('/predictions/spending', { params: { horizon_days: horizonDays } }),
  savingsAdvisor: () => client.get('/predictions/savings-advisor'),

  // fraud
  scanFraud: () => client.post('/fraud/scan'),
  listFraudAlerts: () => client.get('/fraud/alerts'),

  // chatbot
  askChatbot: (message, history) => client.post('/chatbot/ask', { message, history }),
  suggestedQuestions: () => client.get('/chatbot/suggested-questions'),

  // credit health
  creditHealthEstimate: () => client.get('/credit-health/estimate'),

  // investments
  investmentEducation: () => client.get('/investments/education'),

  // reports
  monthlyReportUrl: (month) => `${API_URL}/reports/monthly-pdf${month ? `?month=${month}` : ''}`,
}
