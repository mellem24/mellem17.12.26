import { useProfiles, useUpdateProfileStatus } from "@/hooks/use-profiles";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminProfiles() {
  const { data: profiles, isLoading } = useProfiles();
  const { mutate: updateStatus } = useUpdateProfileStatus();
  const { toast } = useToast();

  const handleAction = (id: number, status: "approved" | "rejected") => {
    updateStatus({ id, status }, {
      onSuccess: () => toast({ title: `Profile ${status}` })
    });
  };

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-display font-bold">Profile Requests</h1>

      <div className="grid gap-4">
        {profiles?.map((profile) => (
          <Card key={profile.id} className="border-border/60">
            <CardContent className="p-6 flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-lg">{profile.businessName}</h3>
                  <Badge variant={profile.role === 'supplier' ? 'default' : 'secondary'}>{profile.role}</Badge>
                </div>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>TIN: {profile.tin}</p>
                  <p>{profile.address} • {profile.contactPhone}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right mr-4">
                  <div className="text-sm font-medium">Status</div>
                  <Badge 
                    variant="outline" 
                    className={
                      profile.status === 'pending' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                      profile.status === 'approved' ? 'bg-green-100 text-green-700 border-green-200' :
                      'bg-red-100 text-red-700 border-red-200'
                    }
                  >
                    {profile.status}
                  </Badge>
                </div>
                
                {profile.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => handleAction(profile.id, 'approved')}
                    >
                      <Check className="w-4 h-4 mr-1" /> Approve
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => handleAction(profile.id, 'rejected')}
                    >
                      <X className="w-4 h-4 mr-1" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
