import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { SettingsPage } from '@/pages/settings'
import { queryClient } from '@/shared/api'
import { KoiPond, ToastRegion } from '@/shared/ui'
import { AppLayout } from './layout/AppLayout'
import { AuthGate } from './providers/AuthGate'
import { CrashBoundary } from './providers/CrashBoundary'
import { HouseholdGate } from './providers/HouseholdGate'
import { MergeGate } from './providers/MergeGate'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Пруд один на все экраны — от приветствия до вкладок — и не перезапускается при
          переходе между ними. Пока идёт загрузка, его нет: карпы проявляются после неё. */}
      <KoiPond />
      <CrashBoundary place="app">
        <AuthGate>
          {(user) => (
            <MergeGate user={user} key={user.id}>
              <HouseholdGate user={user}>
                <BrowserRouter>
                  <Routes>
                    <Route element={<AppLayout />}>
                      {/* «Дом» и «Покупки» рисует сам каркас: они остаются в памяти (AppLayout). */}
                      <Route index element={null} />
                      <Route path="shopping" element={null} />
                      <Route path="settings" element={<SettingsPage />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                  </Routes>
                </BrowserRouter>
              </HouseholdGate>
            </MergeGate>
          )}
        </AuthGate>
      </CrashBoundary>
      <ToastRegion />
    </QueryClientProvider>
  )
}
