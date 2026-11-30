import { WhiteboardToolPalette } from '@/components/domain/whiteboard/layout/WhiteboardToolPalette';

export default {
  title: 'Domain/Whiteboard/WhiteboardToolPalette',
  component: WhiteboardToolPalette,
  decorators: [
    (Story) => (
      <div className="relative h-[420px] w-full bg-background">
        <Story />
      </div>
    ),
  ],
};

export const Default = {
  args: {
    activeTool: 'select',
  },
};

export const WithSelectedNode = {
  args: {
    activeTool: 'select',
    selectedNode: { id: 'n1', type: 'mind', color: 'blue', text: '핵심 노드' },
  },
};
