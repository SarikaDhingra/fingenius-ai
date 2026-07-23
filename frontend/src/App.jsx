import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'

import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import BudgetPlanner from './pages/BudgetPlanner'
import Goals from './pages/Goals'
import Predictions from './pages/Predictions'
import FraudAlerts from './pages/FraudAlerts'
import Chatbot from './pages/Chatbot'
import CreditHealth from './pages/CreditHealth'
import Investments from './pages/Investments'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/budget" element={<BudgetPlanner />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/predictions" element={<Predictions />} />
            <Route path="/fraud-alerts" element={<FraudAlerts />} />
            <Route path="/chatbot" element={<Chatbot />} />
            <Route path="/credit-health" element={<CreditHealth />} />
            <Route path="/investments" element={<Investments />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
