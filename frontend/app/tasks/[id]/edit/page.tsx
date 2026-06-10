import { TaskFormView } from "@/features/tasks/components/views/task-form-view"

interface EditTaskPageProps {
  params: Promise<{ id: string }>
}

export default async function EditTaskPage({ params }: EditTaskPageProps) {
  const { id } = await params
  return <TaskFormView mode="edit" taskId={id} />
}
