import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Eye, Edit, Trash2, MapPin, Gauge } from "lucide-react";
import { Card3D } from "./Card3D";
import { ImageWithFallback } from "./figma/ImageWithFallback";

interface VehicleCardProps {
  id: string;
  name: string;
  model: string;
  licensePlate: string;
  status: "available" | "in-use" | "maintenance";
  mileage: string;
  location: string;
  image: string;
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function VehicleCard({
  name,
  model,
  licensePlate,
  status,
  mileage,
  location,
  image,
  onView,
  onEdit,
  onDelete,
}: VehicleCardProps) {
  const statusColors = {
    available: "bg-green-500",
    "in-use": "bg-blue-500",
    maintenance: "bg-orange-500",
  };

  const statusLabels = {
    available: "Disponible",
    "in-use": "En service",
    maintenance: "Maintenance",
  };

  return (
    <Card3D intensity="medium" glowEffect shimmerEffect>
      <Card className="overflow-hidden shadow-3d-floating border-2 hover:glow-effect-primary transition-all duration-300 bg-card/50 backdrop-blur-sm group">
        <div className="relative h-48 overflow-hidden">
          <motion.div
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.4 }}
            className="w-full h-full"
          >
            <ImageWithFallback
              src={image}
              alt={name}
              className="w-full h-full object-cover"
            />
          </motion.div>
          <div className="absolute top-4 right-4">
            <Badge className={`${statusColors[status]} text-white border-0`}>
              {statusLabels[status]}
            </Badge>
          </div>
        </div>
        
        <div className="p-6 space-y-4">
          <div>
            <h3 className="mb-1">{name}</h3>
            <p className="text-sm text-muted-foreground">{model}</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="p-1.5 rounded-md bg-primary/10">
                <Gauge className="h-4 w-4" />
              </div>
              <span>{mileage} km</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="p-1.5 rounded-md bg-primary/10">
                <MapPin className="h-4 w-4" />
              </div>
              <span>{location}</span>
            </div>
          </div>

          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground mb-3">Immatriculation: {licensePlate}</p>
            <div className="flex gap-2">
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
        </div>
      </Card>
    </Card3D>
  );
}