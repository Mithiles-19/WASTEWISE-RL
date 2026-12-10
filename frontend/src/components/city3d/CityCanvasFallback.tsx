import React from 'react';
import { CityNetwork, BinInfo, TruckInfo, RouteDetails } from '../../types/simulation';
import { CityMap2D } from '../city2d/CityMap2D';

interface FallbackProps {
  city: CityNetwork;
  bins: Record<string, BinInfo>;
  truck: TruckInfo;
  selectedRoute: RouteDetails | null;
  onSelectBin: (binId: string) => void;
  onFollowRoute?: (destination: string) => void;
  onSwitchTo3D?: () => void;
  onToggleFocus?: () => void;
  isFocused?: boolean;
}

export const CityCanvasFallback: React.FC<FallbackProps> = ({
  city,
  bins,
  truck,
  selectedRoute,
  onSelectBin,
  onFollowRoute,
  onSwitchTo3D,
  onToggleFocus,
  isFocused,
}) => {
  return (
    <div className="w-full h-full relative">
      <CityMap2D
        city={city}
        bins={bins}
        truck={truck}
        selectedRoute={selectedRoute}
        onSelectBin={onSelectBin}
        onFollowRoute={onFollowRoute}
        onSwitchTo3D={onSwitchTo3D}
        onToggleFocus={onToggleFocus}
        isFocused={isFocused}
      />
    </div>
  );
};
