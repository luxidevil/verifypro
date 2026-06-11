import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Shield, Zap, CheckCircle2 } from "lucide-react";

export default function Landing() {
  return (
    <div className="relative overflow-hidden">
      {/* Hero Section */}
      <section className="pt-24 pb-32 md:pt-32 md:pb-48 px-4 text-center">
        <div className="container mx-auto max-w-4xl">
          <div className="inline-flex items-center justify-center px-4 py-1.5 mb-8 text-sm font-medium rounded-full bg-primary/10 text-primary ring-1 ring-inset ring-primary/20">
            <span className="flex w-2 h-2 rounded-full bg-primary mr-2 animate-pulse" />
            Next-Generation Identity Verification
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-tight">
            Trust at the <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-600">
              Speed of Thought
            </span>
          </h1>
          <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed">
            The premium verification-as-a-service platform for professionals. 
            Purchase credits instantly with USDT and seamlessly verify credentials.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register">
              <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8 font-semibold">
                Start Verifying Now
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg h-14 px-8">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-card/50 border-y border-border/50">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-12">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold">Instant Processing</h3>
              <p className="text-muted-foreground">Credits are loaded immediately via BSC network USDT. No waiting for manual approvals.</p>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold">Bank-Grade Security</h3>
              <p className="text-muted-foreground">Every verification request is processed with end-to-end encryption and cryptographic proofs.</p>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold">Authoritative Results</h3>
              <p className="text-muted-foreground">Direct integrations with primary credential issuers guarantee the authenticity of our data.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
