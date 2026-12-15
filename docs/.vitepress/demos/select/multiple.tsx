import { Select } from 'neba';

const CHANNELS = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'push', label: 'Push notification' },
  { value: 'slack', label: 'Slack' },
  { value: 'webhook', label: 'Webhook', disabled: true }
];

export default function SelectMultiple() {
  return (
    <Select
      multiple
      items={CHANNELS}
      label="Notify by"
      placeholder="Choose channels"
      defaultValue={['email', 'slack']}
    />
  );
}
