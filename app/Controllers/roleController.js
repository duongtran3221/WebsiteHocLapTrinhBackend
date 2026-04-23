import { genUid } from "../utils/uid.js";
import { RolesModel } from "../Models/roleModel.js";

export const RolesController = {
  create: (req, res) => {
    const id = genUid();
    const { name, description } = req.body;
    const data = { id, name, description };

    RolesModel.create(data, (err, result) => {
      if (err) {
        console.error("Create role error:", err);
        return res.status(500).json({ error: "Database error" });
      }
      res.status(201).json({ message: "Role created", id });
    });
  },

  update: (req, res) => {
    const id = req.params.id;
    const { name, description } = req.body;
    const data = { id, name, description };

    RolesModel.update(data, (err, result) => {
      if (err) return res.status(500).json({ error: "Database error" });
      res.json({ message: "Role updated" });
    });
  },

  delete: (req, res) => {
    const id = req.params.id;
    RolesModel.delete(id, (err, result) => {
      if (err) return res.status(500).json({ error: "Database error" });
      res.json({ message: "Role deleted" });
    });
  },

  getById: (req, res) => {
    const id = req.params.id;
    RolesModel.getById(id, (err, role) => {
      if (err) return res.status(500).json({ error: "Database error" });
      if (!role) return res.status(404).json({ message: "Role not found" });
      res.json(role);
    });
  },

  searchPaged: (req, res) => {
    const q = req.query.q || "";
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;

    RolesModel.searchPaged(q, page, pageSize, (err, rows) => {
      if (err) return res.status(500).json({ error: "Database error" });
      res.json(rows);
    });
  },
};
