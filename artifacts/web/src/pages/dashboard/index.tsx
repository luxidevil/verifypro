import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useGetMyBalance, useListServices, useUseService } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Shield, Coins, Plus, Activity, CheckCircle2 } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: balance, isLoading: balanceLoading } = useGetMyBalance({
    query: { queryKey: ["balance"], enabled: !!user }
  });

  const { data: services, isLoading: servicesLoading } = useListServices({
    query: { queryKey: ["services"] }
  });

  const useServiceMutation = useUseService();

  const [confirmService, setConfirmService] = useState<{ id: number; name: string; cost: number } | null>(null);
  const [result, setResult] = useState<{ referenceId: string; serviceName: string; creditsDeducted: number; newBalance: number } | null>(null);

  const handleUseService = () => {
    if (!confirmService) return;
    useServiceMutation.mutate({ id: confirmService.id }, {
      onSuccess: (data) => {
        setConfirmService(null);
        setResult(data);
        queryClient.invalidateQueries({ queryKey: ["balance"] });
        queryClient.invalidateQueries({ queryKey: ["me"] });
      },
      onError: (err: any) => {
        setConfirmService(null);
        toast({
          title: "Service failed",
          description: err?.message || "Unable to use service.",
          variant: "destructive",
        });
      },
    });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Welcome back, {user?.name}</h1>
          <p className="text-muted-foreground">Manage your verification credits and services.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <Card className="md:col-span-2 bg-gradient-to-br from-card to-card/50 border-primary/20">
          <CardContent className="p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <div className="flex items-center gap-2 text-muted-foreground justify-center sm:justify-start">
                <Coins className="w-5 h-5 text-primary" />
                <span className="font-medium">Available Credits</span>
              </div>
              <div className="text-5xl font-mono font-bold tracking-tight">
                {balanceLoading ? "..." : (balance?.credits ?? 0).toLocaleString()}
              </div>
              <div className="text-sm text-muted-foreground">
                ≈ ${balanceLoading ? "..." : (balance?.usdEquivalent ?? 0).toFixed(2)} USD
              </div>
            </div>
            <div className="w-full sm:w-auto">
              <Link href="/pay">
                <Button size="lg" className="w-full sm:w-auto gap-2">
                  <Plus className="w-5 h-5" />
                  Buy Credits
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Link href="/history">
              <Button variant="outline" className="w-full justify-start">View Transaction History</Button>
            </Link>
            <Button variant="outline" className="w-full justify-start" disabled>API Documentation</Button>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-2xl font-bold tracking-tight mb-6">Available Services</h2>
        {servicesLoading ? (
          <div className="text-muted-foreground">Loading services...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services?.map((service) => {
              const canAfford = !balanceLoading && (balance?.credits ?? 0) >= service.creditCost;
              return (
                <Card key={service.id} className="flex flex-col">
                  <CardHeader>
                    <div className="flex justify-between items-start mb-2">
                      <div className="w-10 h-10 rounded bg-primary/10 flex items-center justify-center text-primary">
                        <Shield className="w-5 h-5" />
                      </div>
                      <div className="text-sm font-mono bg-muted px-2 py-1 rounded">
                        {service.creditCost.toLocaleString()} credits
                      </div>
                    </div>
                    <CardTitle className="text-xl">{service.name}</CardTitle>
                    <CardDescription className="line-clamp-2">
                      {service.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto pt-4">
                    <Button
                      className="w-full"
                      variant={canAfford ? "default" : "secondary"}
                      disabled={!canAfford}
                      onClick={() => setConfirmService({ id: service.id, name: service.name, cost: service.creditCost })}
                    >
                      {canAfford ? "Use Service" : "Insufficient Credits"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}

            {services?.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground border rounded-lg border-dashed">
                No services available at the moment.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirm dialog */}
      <Dialog open={!!confirmService} onOpenChange={(open) => { if (!open) setConfirmService(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Service Use</DialogTitle>
            <DialogDescription>
              You are about to use <strong>{confirmService?.name}</strong> for{" "}
              <strong>{confirmService?.cost?.toLocaleString()} credits</strong>.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmService(null)}>Cancel</Button>
            <Button onClick={handleUseService} disabled={useServiceMutation.isPending}>
              {useServiceMutation.isPending ? "Processing..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success dialog */}
      <Dialog open={!!result} onOpenChange={(open) => { if (!open) setResult(null); }}>
        <DialogContent>
          <DialogHeader>
            <div className="flex justify-center mb-4">
              <CheckCircle2 className="w-14 h-14 text-green-500" />
            </div>
            <DialogTitle className="text-center">Verification Complete</DialogTitle>
            <DialogDescription className="text-center">
              <strong>{result?.serviceName}</strong> was successfully used.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-muted rounded-lg p-4 text-center my-2">
            <div className="text-xs text-muted-foreground mb-1">Reference ID</div>
            <div className="font-mono text-lg font-bold tracking-widest">{result?.referenceId}</div>
          </div>
          <div className="flex justify-between text-sm px-1">
            <span className="text-muted-foreground">Credits deducted</span>
            <span className="font-medium text-destructive">-{result?.creditsDeducted?.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm px-1">
            <span className="text-muted-foreground">New balance</span>
            <span className="font-medium">{result?.newBalance?.toLocaleString()}</span>
          </div>
          <DialogFooter className="mt-4">
            <Button className="w-full" onClick={() => setResult(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
