import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Mail,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react';
import { type OrganizerApplication } from '../../types';

interface OrganizerApplicationsProps {
  applications: OrganizerApplication[];
  onApprove: (userId: string) => void;
  onReject: (userId: string) => void;
  processingId?: string | null;
}

export function OrganizerApplications({
  applications,
  onApprove,
  onReject,
  processingId,
}: OrganizerApplicationsProps) {
  return (
    <div id='applications-section'>
      <div className='flex items-center justify-between mb-6'>
        <h2 className='text-2xl font-black uppercase tracking-wider'>
          <span className='inline-block w-3 h-3 bg-purple-500 mr-3'></span>
          PENDING ORGANIZER APPLICATIONS
        </h2>
        <Badge className='bg-purple-500 text-white px-3 py-1'>
          {applications.length} PENDING
        </Badge>
      </div>

      <div className='grid lg:grid-cols-2 gap-6'>
        {applications.slice(0, 4).map(application => (
          <Card
            key={application._id}
            className='border-l-4 border-l-purple-500'>
            <CardContent className='p-6'>
              <div className='flex justify-between items-start mb-4'>
                <div>
                  <h3 className='text-xl font-bold'>{application.fullName}</h3>
                  <div className='flex items-center gap-3 mt-2'>
                    <Badge variant='secondary'>
                      {application.department}{application.graduationYear ? ` • Batch of ${application.graduationYear}` : ''}
                    </Badge>
                    <Badge variant='outline'>{application.collegeId}</Badge>
                  </div>
                </div>
                <Badge className='bg-amber-500'>
                  <Clock className='h-3 w-3 mr-1' />
                  PENDING
                </Badge>
              </div>

              <div className='space-y-4'>
                <div className='flex items-center gap-3 text-sm'>
                  <Mail className='h-4 w-4 text-muted-foreground' />
                  <span>{application.email}</span>
                </div>

                <div>
                  <h4 className='font-semibold mb-2'>Application Reason:</h4>
                  <p className='text-sm text-muted-foreground bg-gray-50 dark:bg-gray-800 p-3 rounded'>
                    {application.organizerApplication.reason}
                  </p>
                </div>

                <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                  <Calendar className='h-4 w-4' />
                  Applied on{' '}
                  {new Date(
                    application.organizerApplication.appliedAt
                  ).toLocaleDateString()}
                </div>
              </div>

              <div className='flex gap-3 mt-6 pt-6 border-t'>
                <Button
                  onClick={() => onApprove(application._id)}
                  disabled={processingId === application._id}
                  className='flex-1 bg-green-600 hover:bg-green-700'>
                  {processingId === application._id ? (
                    <Loader2 className='h-4 w-4 animate-spin mr-2' />
                  ) : (
                    <CheckCircle className='h-4 w-4 mr-2' />
                  )}
                  Approve
                </Button>
                <Button
                  onClick={() => onReject(application._id)}
                  disabled={processingId === application._id}
                  variant='destructive'
                  className='flex-1'>
                  {processingId === application._id ? (
                    <Loader2 className='h-4 w-4 animate-spin mr-2' />
                  ) : (
                    <XCircle className='h-4 w-4 mr-2' />
                  )}
                  Reject
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {applications.length > 4 && (
        <div className='mt-6 text-center'>
          <Button variant='outline'>
            <a href='/faculty/applications'>
              VIEW ALL APPLICATIONS ({applications.length})
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}
