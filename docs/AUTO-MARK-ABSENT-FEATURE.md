# Auto-Mark Absent Feature

## Overview
Automatically marks students as absent if they haven't been marked present for a class on a given day.

## Features

### 1. Automatic Daily Scheduler
- **Runs Daily**: Automatically runs at 11:59 PM (configurable)
- **All Classes**: Processes all active classes
- **All Students**: Marks unmarked students as absent
- **Configuration**: Can be enabled/disabled in `.env`

### 2. Manual Trigger (Per Class)
- **Button in Class Detail**: Teachers can manually trigger for their class
- **Today's Date**: Marks students absent for today
- **Confirmation**: Requires confirmation before marking
- **Feedback**: Shows how many students were marked

### 3. API Endpoints
- `POST /attendance/auto-mark-absent` - Mark all classes (admin)
- `POST /attendance/auto-mark-absent/:classId` - Mark specific class

## Configuration

In `.env` file:

```env
# Enable/disable auto-mark feature
AUTO_MARK_ABSENT=true

# Time to run daily (24-hour format)
AUTO_MARK_TIME=23:59
```

## How It Works

1. **At scheduled time** (or manual trigger):
   - Gets all active classes
   - For each class, gets all enrolled students
   - Checks who has attendance records for today
   - Marks remaining students as "absent"

2. **Marking Details**:
   - Status: `absent`
   - Method: `auto`
   - Marked By: `null` (system)
   - Lectures: Based on class duration

3. **Student Stats**: Automatically updates each student's attendance statistics

## Use Cases

### Daily Automatic Run
- End of day cleanup
- Ensures all students have attendance records
- No manual intervention needed

### Manual Teacher Trigger
- After class ends
- Before generating reports
- When attendance collection window closes

### API Integration
- Batch processing
- Custom workflows
- External system integration

## Example Workflow

**Scenario**: Teacher holds a class and some students don't show up

1. **During Class**:
   - Students scan QR code to mark attendance
   - Or teacher manually marks present students

2. **After Class** (Manual Option):
   - Teacher clicks "Auto Mark Absent" button
   - System identifies unmarked students
   - Marks them as absent automatically

3. **End of Day** (Automatic Option):
   - System runs at 11:59 PM
   - Processes all classes
   - Marks all unmarked students as absent

## Benefits

✅ **No Manual Work**: Teachers don't need to manually mark each absent student  
✅ **Complete Records**: Ensures every student has an attendance record  
✅ **Accurate Analytics**: Reports and analytics have complete data  
✅ **Time Saving**: Automated daily processing  
✅ **Flexible**: Both automatic and manual options  

## Testing

### Test Manual Trigger
1. Go to a class detail page
2. Don't mark some students present
3. Click "Auto Mark Absent" button
4. Verify those students are marked absent

### Test API Endpoint
```bash
# For specific class
curl -X POST http://localhost:3000/attendance/auto-mark-absent/1 \
  -H "Content-Type: application/json" \
  -d '{"date": "2026-04-27"}'
```

### Test Scheduler
1. Set `AUTO_MARK_ABSENT=true` in `.env`
2. Set `AUTO_MARK_TIME` to a few minutes from now
3. Restart server
4. Wait for scheduled time
5. Check logs for execution

## Logs

The system logs all auto-mark operations:

```
[info] Auto-mark absent started { date: '2026-04-27' }
[info] Auto-marked students absent { classId: 1, className: 'CS101', count: 3 }
[info] Auto-mark absent completed { date: '2026-04-27', totalMarked: 15 }
```

## Important Notes

⚠️ **Irreversible**: Once marked absent, teacher must manually change status if needed  
⚠️ **Production**: Enable only after testing in development  
⚠️ **Timing**: Choose appropriate time when all classes have ended  
⚠️ **Notifications**: Consider adding email notifications to students marked absent  

## Future Enhancements

- [ ] Email notifications to absent students
- [ ] Grace period before marking absent
- [ ] Weekend/holiday detection
- [ ] Class-specific schedules
- [ ] Attendance collection window configuration
- [ ] Bulk undo functionality
