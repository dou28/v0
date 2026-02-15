import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Eye, Edit, Trash2, Phone, Mail } from "lucide-react";
import { Card3D } from "./Card3D";
import { ImageWithFallback } from "./figma/ImageWithFallback";

interface DriverCardProps {
  id: string;
  name: string;
  license: string;
  status: "active" | "inactive" | "on-leave";
  phone: string;
  email: string;
  rating: number;
  trips: number;
  image: string;
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function DriverCard({
  name,
  license,
  status,
  phone,
  email,
  rating,
  trips,
  image,
  onView,
  onEdit,
  onDelete,
}: DriverCardProps) {
  const statusColors = {
    active: "bg-green-500",
    inactive: "bg-gray-500",
    "on-leave": "bg-orange-500",
  };

  const statusLabels = {
    active: "Actif",
    inactive: "Inactif",
    "on-leave": "En congé",
  };

  return (
    <Card3D intensity="medium" glowEffect shimmerEffect>
      <Card className="overflow-hidden shadow-3d-floating border-2 hover:glow-effect-primary transition-all duration-300 bg-card/50 backdrop-blur-sm group">
        <div className="relative h-48 overflow-hidden bg-gradient-to-br from-primary/20 to-primary/5">
          <motion.div
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.4 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-background shadow-xl">
              <ImageWithFallback
                src={image}
                alt={name}
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
          <div className="absolute top-4 right-4">
            <Badge className={`${statusColors[status]} text-white border-0`}>
              {statusLabels[status]}
            </Badge>
          </div>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="text-center">
            <h3 className="mb-1">{name}</h3>
            <p className="text-sm text-muted-foreground">Permis: {license}</p>
          </div>

          <div className="flex justify-center gap-6 py-2">
            <div className="text-center">
              <p className="text-2xl">⭐</p>
              <p className="text-sm text-muted-foreground">{rating}/5</p>
            </div>
            <div className="text-center">
              <p className="text-2xl">🚗</p>
              <p className="text-sm text-muted-foreground">{trips} trajets</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="p-1.5 rounded-md bg-primary/10">
                <Phone className="h-4 w-4" />
              </div>
              <span>{phone}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="p-1.5 rounded-md bg-primary/10">
                <Mail className="h-4 w-4" />
              </div>
              <span className="truncate">{email}</span>
            </div>
          </div>

          <div className="pt-2 border-t flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onView}
              className="flex-1 group"
            >
              <Eye className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" />
              Voir
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onEdit}
              className="group"
            >
              <Edit className="h-4 w-4 group-hover:scale-110 transition-transform" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onDelete}
              className="group text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4 group-hover:scale-110 transition-transform" />
            </Button>
          </div>
        </div>
      </Card>
    </Card3D>
  );
}