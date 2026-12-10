import DashboardLayout from '../../layouts/DashboardLayout'
import ResultCard from '../../components/ResultCard'

export default function StudentResult() {
  return (
    <DashboardLayout role="student">
      <h1 style={{ fontFamily: 'Fredoka, sans-serif', color: '#1B1340' }}>My Result</h1>
      <ResultCard />
    </DashboardLayout>
  )
}
