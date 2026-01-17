import MapSelect from './MapSelect';
import { useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const StandSelection = ({ userData, onNext, onBack }) => {
    // Restore selection from userData if available
    const [selectedStand, setSelectedStand] = useState(
        userData?.standId ? { standId: userData.standId, standSize: userData.standSize } : null
    );

    const { t } = useTranslation();

    const handleStandSelect = (stand) => {
        setSelectedStand(stand);
    };

    const handleConfirm = () => {
        if (selectedStand) {
            onNext(selectedStand);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <LayoutGrid className="text-primary" />
                            {t('stand_selection.title')}
                        </h2>
                        <p className="text-gray-500 text-sm mt-1">
                            {t('stand_selection.subtitle')}
                        </p>
                    </div>

                </div>

                {/* Map Component */}
                <MapSelect onSelect={handleStandSelect} />


            </div>
        </div>
    );
};

export default StandSelection;
