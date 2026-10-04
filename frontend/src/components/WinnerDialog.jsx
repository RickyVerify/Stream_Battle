import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Crown, RotateCcw } from "lucide-react";

export const WinnerDialog = ({ winner, onClose, onRematch }) => (
  <Dialog open={!!winner} onOpenChange={(o) => !o && onClose()}>
    <DialogContent className="winner-dialog" data-testid="winner-dialog">
      {winner && (
        <div className="text-center space-y-4 py-4">
          <Crown size={48} className="mx-auto text-amber-400 crown" />
          <DialogTitle className="text-3xl font-black heading">Vince {winner.name}!</DialogTitle>
          <div className="winner-ball mx-auto" style={{ background: winner.color, boxShadow: `0 0 60px ${winner.color}` }} />
          <DialogDescription className="muted" data-testid="winner-details">
            Ultima sopravvissuta su {winner.participants} palline in {winner.time.toFixed(1)}s
          </DialogDescription>
          <button className="btn btn-primary mx-auto" onClick={onRematch} data-testid="rematch-button"><RotateCcw size={16} /> Rivincita</button>
        </div>
      )}
    </DialogContent>
  </Dialog>
);
