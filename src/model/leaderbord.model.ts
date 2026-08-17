import { Schema, Types, model } from 'mongoose';

export interface Leaderbord {
  teamId: Types.ObjectId;
  matchId: Types.ObjectId;
  points: number;
  goals: number;
  createdAt: Date;
  updatedAt: Date;
}

const leaderbordSchema = new Schema<Leaderbord>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
    matchId: { type: Schema.Types.ObjectId, ref: 'Match', required: true },
    points: { type: Number, required: true, min: 0 },
    goals: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

// One row per team per match.
leaderbordSchema.index({ matchId: 1, teamId: 1 }, { unique: true });

export const LeaderbordModel = model<Leaderbord>('Leaderbord', leaderbordSchema);
