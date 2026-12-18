import { Navigate } from 'react-router-dom'

// Legacy "/" entry gate retired in favor of direct Tournament Hub at "/".
export default function Landing() {
  return <Navigate to="/" replace />
}
