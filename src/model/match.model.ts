import { Schema, Types, model } from 'mongoose';

export const MATCH_RESULTS = ['draw', 'non-draw'] as const;
export type MatchResult = (typeof MATCH_RESULTS)[number];

export interface Match {
  team1Id: Types.ObjectId;
  team2Id: Types.ObjectId;
  result: MatchResult;
  winnerTeamId: Types.ObjectId | null;
  team1Goals: number;
  team2Goals: number;
  createdAt: Date;
  updatedAt: Date;
}

const matchSchema = new Schema<Match>(
  {
    team1Id: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
    team2Id: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
    result: { type: String, enum: MATCH_RESULTS, required: true },
    winnerTeamId: {
      type: Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
      // Required only when the match was not a draw.
      required: function (this: Match) {
        return this.result === 'non-draw';
      },
    },
    team1Goals: { type: Number, required: true, min: 0 },
    team2Goals: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

export const MatchModel = model<Match>('Match', matchSchema);
