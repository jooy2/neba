import { Select } from 'neba';

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'popular', label: 'Most popular' },
  { value: 'price', label: 'Lowest price' }
];

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'grace', label: 'Grace Hopper' },
  { value: 'alan', label: 'Alan Turing' }
];

export default function SelectCloseOnSelect() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      <Select
        indicator="radio"
        closeOnSelect={false}
        items={SORTS}
        label="Sort by"
        defaultValue="newest"
      />
      <Select multiple closeOnSelect items={PEOPLE} label="Assignee" placeholder="Pick people" />
    </div>
  );
}
