import TagSortTabs from '@/components/domain/tag-list/ui/TagSortTabs';

export default {
  title: 'Domain/TagList/TagSortTabs',
  component: TagSortTabs,
};

export const Trending = {
  args: {
    currentSort: 'trending',
    onSortChange: () => {},
  },
};

export const Alphabet = {
  args: {
    currentSort: 'alphabet',
    onSortChange: () => {},
  },
};
