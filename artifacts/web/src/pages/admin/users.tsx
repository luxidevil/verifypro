import { useState } from "react";
import { useAdminListUsers, useAdminAdjustCredits, useAdminCreateUser } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Users, MoreVertical, Coins, Database, UserPlus } from "lucide-react";
import { format } from "date-fns";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function AdminUsers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useAdminListUsers({
    query: { queryKey: ["admin-users"] }
  });

  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({ email: "", password: "", name: "", credits: "0", isAdmin: false });

  const adjustMutation = useAdminAdjustCredits();
  const createMutation = useAdminCreateUser();

  const handleAdjustCredits = () => {
    if (!selectedUser) return;
    const numDelta = parseInt(delta);
    if (isNaN(numDelta)) {
      toast({ title: "Invalid amount", variant: "destructive" });
      return;
    }
    adjustMutation.mutate({ id: selectedUser.id, data: { delta: numDelta, reason } }, {
      onSuccess: () => {
        toast({ title: "Credits adjusted successfully" });
        setIsAdjustOpen(false);
        queryClient.invalidateQueries({ queryKey: ["admin-users"] });
        setDelta(""); setReason("");
      },
      onError: () => toast({ title: "Failed to adjust credits", variant: "destructive" }),
    });
  };

  const handleCreateUser = () => {
    if (!newUser.email || !newUser.password || !newUser.name) {
      toast({ title: "Email, password, and name are required", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      data: {
        email: newUser.email,
        password: newUser.password,
        name: newUser.name,
        credits: parseInt(newUser.credits) || 0,
        isAdmin: newUser.isAdmin,
      }
    }, {
      onSuccess: () => {
        toast({ title: "User created successfully" });
        setIsCreateOpen(false);
        queryClient.invalidateQueries({ queryKey: ["admin-users"] });
        setNewUser({ email: "", password: "", name: "", credits: "0", isAdmin: false });
      },
      onError: (err: any) => toast({ title: err?.message || "Failed to create user", variant: "destructive" }),
    });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">User Management</h1>
          <p className="text-muted-foreground">View users, create accounts, and adjust credit balances.</p>
        </div>
        <Button className="gap-2" onClick={() => setIsCreateOpen(true)}>
          <UserPlus className="w-4 h-4" />
          Create User
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            All Users
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading users...</div>
          ) : !users?.length ? (
            <div className="text-center py-12 text-muted-foreground border rounded-lg border-dashed">No users found.</div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="font-medium">{user.name}</div>
                        <div className="text-sm text-muted-foreground">{user.email}</div>
                      </TableCell>
                      <TableCell>
                        {user.isAdmin ? (
                          <Badge variant="default" className="bg-primary/20 text-primary hover:bg-primary/30">Admin</Badge>
                        ) : (
                          <Badge variant="secondary">User</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="font-mono text-primary font-medium flex items-center gap-1">
                          <Database className="w-3 h-3" />
                          {user.credits.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(user.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => { setSelectedUser(user); setIsAdjustOpen(true); }}>
                              <Coins className="mr-2 h-4 w-4" />
                              Adjust Credits
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Adjust credits dialog */}
      <Dialog open={isAdjustOpen} onOpenChange={setIsAdjustOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Credits</DialogTitle>
            <DialogDescription>
              Modify balance for {selectedUser?.name} ({selectedUser?.email}). Current balance: {selectedUser?.credits?.toLocaleString()}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="delta">Amount (+ or -)</Label>
              <Input id="delta" type="number" placeholder="e.g. 500 or -100" value={delta} onChange={(e) => setDelta(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="reason">Reason (Optional)</Label>
              <Input id="reason" placeholder="e.g. Manual override, refund" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAdjustOpen(false)}>Cancel</Button>
            <Button onClick={handleAdjustCredits} disabled={adjustMutation.isPending || !delta}>
              {adjustMutation.isPending ? "Applying..." : "Apply Adjustment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create user dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New User</DialogTitle>
            <DialogDescription>Add a new user account to the platform.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="new-name">Full Name</Label>
              <Input id="new-name" placeholder="John Doe" value={newUser.name} onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="new-email">Email</Label>
              <Input id="new-email" type="email" placeholder="user@example.com" value={newUser.email} onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="new-password">Password</Label>
              <Input id="new-password" type="password" placeholder="Min. 6 characters" value={newUser.password} onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="new-credits">Starting Credits</Label>
              <Input id="new-credits" type="number" placeholder="0" value={newUser.credits} onChange={(e) => setNewUser((u) => ({ ...u, credits: e.target.value }))} />
            </div>
            <div className="flex items-center gap-3">
              <Switch id="new-admin" checked={newUser.isAdmin} onCheckedChange={(v) => setNewUser((u) => ({ ...u, isAdmin: v }))} />
              <Label htmlFor="new-admin">Admin account</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateUser} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
