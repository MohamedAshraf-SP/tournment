import { Schema, model } from 'mongoose';

export interface Team {
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

const teamSchema = new Schema<Team>(
  {
    name: { type: String, required: true, trim: true, unique: true },
  },
  { timestamps: true },
);

export const TeamModel = model<Team>('Team', teamSchema);
