import { Select } from 'neba';

const PLANS = [
  { value: 'starter', label: 'Starter' },
  { value: 'team', label: 'Team' },
  { value: 'business', label: 'Business' }
];

const TAGS = [
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature' },
  { value: 'docs', label: 'Docs' }
];

export default function SelectIndicator() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      <Select items={PLANS} label="Check" defaultValue="team" />
      <Select indicator="radio" items={PLANS} label="Radio" defaultValue="team" />
      <Select multiple items={TAGS} label="Checkbox" defaultValue={['bug']} />
      <Select
        multiple
        indicator="check"
        items={TAGS}
        label="Check, multiple"
        defaultValue={['bug']}
      />
    </div>
  );
}
