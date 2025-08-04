import { useState } from 'react';
import { format, addDays, addHours, isAfter } from 'date-fns';

interface ScheduleFormProps {
  initialDate?: Date;
  onSchedule: (date: Date | null) => void;
}

export default function ScheduleForm({ initialDate, onSchedule }: ScheduleFormProps) {
  const [scheduleType, setScheduleType] = useState<'now' | 'later'>(initialDate ? 'later' : 'now');
  const [scheduledDate, setScheduledDate] = useState<string>(
    initialDate 
      ? format(initialDate, 'yyyy-MM-dd')
      : format(new Date(), 'yyyy-MM-dd')
  );
  const [scheduledTime, setScheduledTime] = useState<string>(
    initialDate 
      ? format(initialDate, 'HH:mm')
      : format(addHours(new Date(), 1), 'HH:mm')
  );
  
  // Calculate minimum date (today)
  const today = format(new Date(), 'yyyy-MM-dd');
  
  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (scheduleType === 'now') {
      onSchedule(null);
      return;
    }
    
    // Combine date and time
    const scheduledDateTime = new Date(`${scheduledDate}T${scheduledTime}`);
    
    // Validate that the date is in the future
    if (!isAfter(scheduledDateTime, new Date())) {
      alert('Please select a future date and time.');
      return;
    }
    
    onSchedule(scheduledDateTime);
  };
  
  // Generate quick schedule options
  const quickOptions = [
    { label: 'Today 8:00 PM', value: format(new Date().setHours(20, 0, 0, 0), 'yyyy-MM-dd HH:mm') },
    { label: 'Tomorrow 9:00 AM', value: format(addDays(new Date().setHours(9, 0, 0, 0), 1), 'yyyy-MM-dd HH:mm') },
    { label: 'Tomorrow 6:00 PM', value: format(addDays(new Date().setHours(18, 0, 0, 0), 1), 'yyyy-MM-dd HH:mm') },
  ];
  
  // Handle quick option selection
  const handleQuickOption = (option: string) => {
    const [date, time] = option.split(' ');
    setScheduledDate(date);
    setScheduledTime(time);
    setScheduleType('later');
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex space-x-4">
        <label className="flex items-center">
          <input
            type="radio"
            name="scheduleType"
            value="now"
            checked={scheduleType === 'now'}
            onChange={() => setScheduleType('now')}
            className="mr-2"
          />
          Post now (draft)
        </label>
        
        <label className="flex items-center">
          <input
            type="radio"
            name="scheduleType"
            value="later"
            checked={scheduleType === 'later'}
            onChange={() => setScheduleType('later')}
            className="mr-2"
          />
          Schedule for later
        </label>
      </div>
      
      {scheduleType === 'later' && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                min={today}
                className="w-full p-2 border rounded-md"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full p-2 border rounded-md"
                required
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quick Schedule</label>
            <div className="flex flex-wrap gap-2">
              {quickOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleQuickOption(option.value)}
                  className="bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded-full text-sm"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      
      <div className="pt-4">
        <button
          type="submit"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md"
        >
          {scheduleType === 'now' ? 'Save as Draft' : 'Schedule Post'}
        </button>
      </div>
    </form>
  );
}
