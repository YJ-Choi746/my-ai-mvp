import { DemoPanel } from './components/DemoPanel'
import { ShellPreview } from './screens/ShellPreview'
import { DemoProvider } from './state/DemoContext'

export default function App() {
  return (
    <DemoProvider>
      <div className="app">
        <ShellPreview />
        <DemoPanel />
      </div>
    </DemoProvider>
  )
}
