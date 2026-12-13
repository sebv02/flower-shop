const express = require("express");
const pool=require("../db");
const{auth,requireAdmin}=require("../middleware/auth");
const{wrap,HttpError}=require("../middleware/http");
const router=express.Router();
router.use(auth,requireAdmin);

router.get("/",wrap(async(req,res)=>{
    const params=[];
    let where="u.role='user'";
    if(req.query.q){where+=" AND u.username LIKE ?";params.push("%"+req.query.q+"%");}
    const[rows]=await pool.query(
        `SELECT u.id,u.username,u.customer_type,u.notify,u.phone,u.address,u.created_at,
        COUNT(o.id) AS orders_count,
        COALESCE(SUM(CASE WHEN o.status<>'cancelled' THEN o.total END),0) AS spent
        FROM users u
        LEFT JOIN orders o ON o.user_id=u.id
        WHERE ${where}
        GROUP BY u.id
        ORDER BY u.id DESC`,params);
    res.json(rows.map((r)=>({...r,spent:Number(r.spent)})));
}));

router.put("/:id",wrap(async(req,res)=>{
    const type=req.body.customer_type;
    if(type!=="regular"&&type!=="frequent")throw new HttpError(400,"Төрөл буруу байна");
    const[result]=await pool.query("UPDATE users SET customer_type=? WHERE id=? AND role='user'",[type,req.params.id]);
    if(result.affectedRows===0)throw new HttpError(404,"Хэрэглэгч олдсонгүй");
    res.json({id:Number(req.params.id),customer_type:type});
}));

router.delete("/:id",wrap(async(req,res)=>{
    const[result]=await pool.query("DELETE FROM users WHERE id =? AND role='user'", [req.params.id]);
    if(result.affectedRows===0)throw new HttpError(404,"Хэрэглэгч олдсонгүй");
    res.json({message:"Устгагдлаа"});
}));

module.exports=router;
