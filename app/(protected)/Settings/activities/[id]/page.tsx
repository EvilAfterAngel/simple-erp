// app/(protected)/Settings/activities/[id]/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, User, Activity as ActivityIcon, FileText, Clock, Hash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import * as T from '../types/activityTypes';
import { getActivityById } from '../actions/activityAction';

export default function ActivityDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = parseInt(params.id as string);
  
  const [activity, setActivity] = useState<T.UserActivity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isNaN(id)) {
      setError('Invalid activity ID');
      setLoading(false);
      return;
    }

    const fetchActivity = async () => {
      try {
        setLoading(true);
        const data = await getActivityById(id);
        setActivity(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch activity details');
        console.error('Error fetching activity:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchActivity();
  }, [id]);

  // Function to parse user string into components
  const parseUserInfo = (userString: string): T.ParsedUserInfo => {
    // Format: "S I (admin@admin.com) (EMP001)"
    const nameMatch = userString.match(/^([^(]+)/);
    const emailMatch = userString.match(/\(([^)]+@[^)]+)\)/);
    const empCodeMatch = userString.match(/\(([^)]+)\)$/);
    
    return {
      name: nameMatch ? nameMatch[0].trim() : userString,
      email: emailMatch ? emailMatch[1] : 'N/A',
      employee_code: empCodeMatch ? empCodeMatch[1] : 'N/A',
      full_string: userString
    };
  };

  // Function to detect activity type from action
  const detectActivityType = (action: string): string => {
    const lowerAction = action.toLowerCase();
    
    if (lowerAction.includes('logged in')) return 'Login';
    if (lowerAction.includes('logged out')) return 'Logout';
    if (lowerAction.includes('created')) return 'Create';
    if (lowerAction.includes('updated') || lowerAction.includes('modified')) return 'Update';
    if (lowerAction.includes('deleted') || lowerAction.includes('removed')) return 'Delete';
    if (lowerAction.includes('approved')) return 'Approve';
    if (lowerAction.includes('rejected') || lowerAction.includes('denied')) return 'Reject';
    if (lowerAction.includes('viewed') || lowerAction.includes('accessed')) return 'View';
    if (lowerAction.includes('exported')) return 'Export';
    if (lowerAction.includes('imported')) return 'Import';
    
    return 'General';
  };

  if (loading) {
    return <ActivityDetailSkeleton />;
  }

  if (error || !activity) {
    return (
      <div className="container mx-auto py-8">
        <Button variant="outline" onClick={() => router.back()} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Go Back
        </Button>
        
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>Unable to load activity details</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-destructive">{error || 'Activity not found'}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const userInfo = parseUserInfo(activity.user);
  const detectedType = activity.activity_type || detectActivityType(activity.action);
  const formattedDate = new Date(activity.timestamp).toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short'
  });

  return (
    <div className="container mx-auto py-8">
      {/* Header with back button */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Activity Details</h1>
            <p className="text-muted-foreground">Detailed view of user activity</p>
          </div>
        </div>
        
        <Badge variant={detectedType === 'Login' ? 'default' : 'secondary'}>
          {detectedType}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Activity Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ActivityIcon className="h-5 w-5" />
              Activity Information
            </CardTitle>
            <CardDescription>Complete details of this activity</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Activity ID */}
            <div className="space-y-2">
              <div className="flex items-center text-sm font-medium">
                <Hash className="mr-2 h-4 w-4" />
                Activity ID
              </div>
              <div className="text-lg font-mono bg-muted p-3 rounded-md">
                {activity.id}
              </div>
            </div>

            {/* Action */}
            <div className="space-y-2">
              <div className="flex items-center text-sm font-medium">
                <FileText className="mr-2 h-4 w-4" />
                Action Performed
              </div>
              <div className="p-3 bg-muted/50 rounded-md border">
                <p className="whitespace-pre-wrap">{activity.action}</p>
              </div>
            </div>

            {/* Extra Data (if available) */}
            {activity.extra_data && (
              <div className="space-y-2">
                <div className="text-sm font-medium">Additional Data</div>
                <div className="p-3 bg-muted/30 rounded-md border">
                  <pre className="text-sm whitespace-pre-wrap overflow-auto max-h-60">
                    {JSON.stringify(activity.extra_data, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {/* Activity Type */}
            <div className="space-y-2">
              <div className="text-sm font-medium">Activity Type</div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">
                  {detectedType}
                </Badge>
                {!activity.activity_type && (
                  <span className="text-xs text-muted-foreground">
                    (Detected from action)
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sidebar Cards */}
        <div className="space-y-6">
          {/* User Information Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                User Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="text-sm font-medium">Name</div>
                <div className="text-sm">{userInfo.name}</div>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <div className="text-sm font-medium">Email</div>
                <div className="text-sm text-blue-600">{userInfo.email}</div>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <div className="text-sm font-medium">Employee Code</div>
                <div className="text-sm font-mono">{userInfo.employee_code}</div>
              </div>
            </CardContent>
          </Card>

          {/* Timing Information Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Timing Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="text-sm font-medium flex items-center">
                  <Calendar className="mr-2 h-4 w-4" />
                  Timestamp (UTC)
                </div>
                <div className="text-sm">{formattedDate}</div>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <div className="text-sm font-medium">Dhaka Time</div>
                <div className="text-sm">{activity.timestamp_dhaka}</div>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <div className="text-sm font-medium">Time Elapsed</div>
                <div className="text-sm">
                  {(() => {
                    const now = new Date();
                    const activityTime = new Date(activity.timestamp);
                    const diffMs = now.getTime() - activityTime.getTime();
                    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                    const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                    
                    if (diffDays > 0) return `${diffDays} days ago`;
                    if (diffHours > 0) return `${diffHours} hours ago`;
                    if (diffMinutes > 0) return `${diffMinutes} minutes ago`;
                    return 'Just now';
                  })()}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions Card */}
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full" variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Activities List
              </Button>
              
              <Button className="w-full" variant="secondary">
                View User&apos;s All Activities
              </Button>
              
              <Button className="w-full" variant="destructive" disabled>
                Delete Activity (Admin Only)
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Skeleton loader component
function ActivityDetailSkeleton() {
  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Skeleton className="h-10 w-10" />
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <Skeleton className="h-6 w-24" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <Skeleton className="h-6 w-40 mb-2" />
            <Skeleton className="h-4 w-60" />
          </CardHeader>
          <CardContent className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-20 w-full" />
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent className="space-y-4">
                {[1, 2, 3].map((j) => (
                  <div key={j}>
                    <Skeleton className="h-4 w-20 mb-2" />
                    <Skeleton className="h-4 w-full" />
                    {j < 3 && <Skeleton className="h-px w-full my-2" />}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}