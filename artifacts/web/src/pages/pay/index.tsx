import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useVerifyPayment } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Copy, Wallet, ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  txHash: z.string().min(10, "Please enter a valid transaction hash"),
});

export default function Pay() {
  const { toast } = useToast();
  const verifyPaymentMutation = useVerifyPayment();
  const [successData, setSuccessData] = useState<any>(null);

  const adminWallet = "0xf6276d548ad04e317bc5c67d18d34ddba36d1907";

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      txHash: "",
    },
  });

  function copyWallet() {
    navigator.clipboard.writeText(adminWallet);
    toast({
      title: "Wallet address copied",
      description: "Paste this into your wallet to send USDT on BEP20.",
    });
  }

  function onSubmit(values: z.infer<typeof formSchema>) {
    verifyPaymentMutation.mutate(
      { data: values },
      {
        onSuccess: (data) => {
          setSuccessData(data);
          form.reset();
        },
        onError: (err: any) => {
          toast({
            variant: "destructive",
            title: "Verification failed",
            description: err?.data?.error || "We couldn't verify this transaction. Ensure it is a valid USDT BEP20 transfer.",
          });
        }
      }
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Buy Credits</h1>
        <p className="text-muted-foreground">Add funds to your account via USDT (BEP20).</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <Card className="border-primary/20 bg-card/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-primary" />
                Step 1: Send USDT
              </CardTitle>
              <CardDescription>
                Send USDT on the Binance Smart Chain (BEP20) network to the address below.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted rounded-lg border flex items-center justify-between gap-4">
                <div className="font-mono text-sm break-all">{adminWallet}</div>
                <Button variant="ghost" size="icon" onClick={copyWallet} className="shrink-0">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg border border-primary/20">
                <div className="font-medium">Exchange Rate</div>
                <div className="text-xl font-bold font-mono text-primary">1 USD = 100 Credits</div>
              </div>
              
              <div className="text-sm text-muted-foreground flex gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-500" />
                <span>Make sure to send ONLY on the BEP20 network. Sending on other networks will result in permanent loss of funds.</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {successData ? (
            <Card className="border-green-500/50 bg-green-500/5">
              <CardHeader>
                <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center text-green-500 mb-4">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <CardTitle>Payment Verified!</CardTitle>
                <CardDescription>Your credits have been added instantly.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-background rounded-lg border">
                    <div className="text-sm text-muted-foreground mb-1">Added</div>
                    <div className="text-2xl font-bold text-green-500">+{successData.creditsAdded}</div>
                  </div>
                  <div className="p-4 bg-background rounded-lg border">
                    <div className="text-sm text-muted-foreground mb-1">New Balance</div>
                    <div className="text-2xl font-bold">{successData.newBalance}</div>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full" onClick={() => setSuccessData(null)}>Make another payment</Button>
              </CardFooter>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowRight className="w-5 h-5 text-primary" />
                  Step 2: Verify Payment
                </CardTitle>
                <CardDescription>
                  Enter the transaction hash of your transfer to receive credits instantly.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="txHash"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Transaction Hash (TxID)</FormLabel>
                          <FormControl>
                            <Input placeholder="0x..." {...field} className="font-mono" />
                          </FormControl>
                          <FormDescription>
                            Find this in your wallet or block explorer after sending.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full" disabled={verifyPaymentMutation.isPending}>
                      {verifyPaymentMutation.isPending ? "Verifying..." : "Verify & Claim Credits"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
