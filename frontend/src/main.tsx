import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { QueryClientProvider } from '@tanstack/react-query'
import { store } from './store/store.ts'
import { queryClient } from './config/queryClient.ts'
import './index.css'
import App from './App.tsx'
import AuthProvider from './provider/AuthProvider.tsx'
import AuthSyncProvider from './provider/AuthSyncProvider.tsx'
import SocketProvider from './provider/SocketProvider.tsx'
import IncomingCallDialog from './components/call/IncomingCallDialog.tsx'
import CallSession from './components/call/CallSession.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient} >
        <AuthSyncProvider>
          <AuthProvider>
            <SocketProvider>
              <App />
              <IncomingCallDialog />
              <CallSession/>
            </SocketProvider>
          </AuthProvider>
        </AuthSyncProvider>
      </QueryClientProvider>
    </Provider>
  </StrictMode>,
)
