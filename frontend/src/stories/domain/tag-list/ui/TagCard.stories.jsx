import TagCard from '@/components/domain/tag-list/ui/TagCard';

export default {
  title: 'Domain/TagList/TagCard',
  component: TagCard,
};

export const Default = {
  args: {
    tag: {
      name: 'Spring Boot',
      postCount: 24,
    },
  },
};
