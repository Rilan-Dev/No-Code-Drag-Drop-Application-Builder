import { EditorProvider } from "@/components/editor/editor-provider"
import { EditorInterface } from "@/components/editor/editor-interface"

export default function Home() {
  return (
    <EditorProvider>
      <EditorInterface />
    </EditorProvider>
  )
}
