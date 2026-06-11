import { useState } from "react";
import { useAdminListServices, useAdminCreateService, useAdminUpdateService, useAdminDeleteService } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Activity, Plus, Edit, Trash2, ShieldAlert } from "lucide-react";
import { Switch } from "@/components/ui/switch";

export default function AdminServices() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: services, isLoading } = useAdminListServices({
    query: { queryKey: ["admin-services"] }
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editingService, setEditingService] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    creditCost: "",
    isActive: true
  });

  const createMutation = useAdminCreateService();
  const updateMutation = useAdminUpdateService();
  const deleteMutation = useAdminDeleteService();

  const handleOpenModal = (service: any = null) => {
    if (service) {
      setEditingService(service);
      setFormData({
        name: service.name,
        description: service.description,
        creditCost: service.creditCost.toString(),
        isActive: service.isActive
      });
    } else {
      setEditingService(null);
      setFormData({
        name: "",
        description: "",
        creditCost: "100",
        isActive: true
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = () => {
    const cost = parseInt(formData.creditCost);
    if (isNaN(cost) || cost <= 0) {
      toast({ title: "Cost must be a positive number", variant: "destructive" });
      return;
    }

    const payload = {
      name: formData.name,
      description: formData.description,
      creditCost: cost,
      isActive: formData.isActive
    };

    if (editingService) {
      updateMutation.mutate({
        id: editingService.id,
        data: payload
      }, {
        onSuccess: () => {
          toast({ title: "Service updated" });
          setIsModalOpen(false);
          queryClient.invalidateQueries({ queryKey: ["admin-services"] });
        }
      });
    } else {
      createMutation.mutate({
        data: payload
      }, {
        onSuccess: () => {
          toast({ title: "Service created" });
          setIsModalOpen(false);
          queryClient.invalidateQueries({ queryKey: ["admin-services"] });
        }
      });
    }
  };

  const handleDelete = () => {
    if (!editingService) return;
    
    deleteMutation.mutate({
      id: editingService.id
    }, {
      onSuccess: () => {
        toast({ title: "Service deleted" });
        setIsDeleteOpen(false);
        queryClient.invalidateQueries({ queryKey: ["admin-services"] });
      }
    });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Service Catalog</h1>
          <p className="text-muted-foreground">Manage the services available for users to purchase.</p>
        </div>
        <Button onClick={() => handleOpenModal()} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Service
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading services...</div>
          ) : !services?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              No services found. Create one to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {services.map((service) => (
                  <TableRow key={service.id}>
                    <TableCell className="font-medium">{service.name}</TableCell>
                    <TableCell className="max-w-[300px] truncate text-muted-foreground" title={service.description}>
                      {service.description}
                    </TableCell>
                    <TableCell>
                      <div className="font-mono bg-muted inline-flex px-2 py-1 rounded text-sm font-medium">
                        {service.creditCost}
                      </div>
                    </TableCell>
                    <TableCell>
                      {service.isActive ? (
                        <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenModal(service)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            setEditingService(service);
                            setIsDeleteOpen(true);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingService ? "Edit Service" : "Create Service"}</DialogTitle>
            <DialogDescription>
              Define what this service provides and how many credits it costs.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Service Name</Label>
              <Input 
                id="name" 
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea 
                id="description" 
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cost">Credit Cost</Label>
              <Input 
                id="cost" 
                type="number"
                value={formData.creditCost}
                onChange={(e) => setFormData({...formData, creditCost: e.target.value})}
              />
            </div>
            <div className="flex items-center justify-between mt-2 p-3 bg-muted rounded-lg border">
              <div className="space-y-0.5">
                <Label htmlFor="active">Active Status</Label>
                <div className="text-sm text-muted-foreground">
                  Allow users to purchase this service
                </div>
              </div>
              <Switch 
                id="active" 
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({...formData, isActive: checked})}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editingService ? "Save Changes" : "Create Service"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="w-5 h-5" />
              Confirm Deletion
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{editingService?.name}"? This action cannot be undone. Users will no longer be able to purchase this service.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Deleting..." : "Delete Service"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
