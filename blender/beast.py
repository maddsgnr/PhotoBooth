import bpy,sys,math,struct
import numpy as np
sys.path.insert(0,'/home/claude/fb')
from lib import *
for n,f in(('bear','1d6df6d1-Bear'),('pig','b0e7bd43-Piglet')):
    s=reset();bpy.ops.wm.usd_import(filepath=f'/mnt/user-data/uploads/{f}.usdz');o=[o for o in s.objects if o.type=='MESH'][0]
    bpy.context.view_layer.objects.active=o;o.select_set(True);W=np.array(o.matrix_world)
    m=o.data;V=np.empty(len(m.vertices)*3);m.vertices.foreach_get('co',V);V=V.reshape(-1,3)@W[:3,:3].T+W[:3,3]
    # X вправо, Z вверх, перед смотрит в -Y -> x,y,z(к зрителю), мм
    P=np.c_[V[:,0],V[:,2],-V[:,1]]*1000;P[:,2]-=P[:,2].min()
    r=np.hypot(P[:,0],P[:,1]);print(n,'мин радиус',r.min(),'z',P[:,2].max());h=r.min();lo=P[:,1].min();print('низ',lo)
    m.vertices.foreach_set('co',P.ravel());o.matrix_world.identity();m.update()
    import bmesh
    from mathutils.bvhtree import BVHTree
    bm=bmesh.new();bm.from_mesh(m);bm.faces.ensure_lookup_table();bm.normal_update();T=BVHTree.FromBMesh(bm);kill=[]
    for q in bm.faces:
        c=q.calc_center_median();r=math.hypot(c.x,c.y);n0=q.normal
        if r<56 or n0.z<-.5:kill.append(q);continue
        ok=False
        for d in(Vector((0,0,1)),Vector((c.x/r,c.y/r,.25)).normalized(),(n0+Vector((0,0,.4))).normalized()):
            if n0.dot(d)>.05 and T.ray_cast(c+n0*.03,d)[0] is None:ok=True;break
        if not ok:kill.append(q)
    print('убрано',len(kill),'из',len(bm.faces));bmesh.ops.delete(bm,geom=kill,context='FACES');bm.to_mesh(m);bm.free()
    b=o.modifiers.new('w','WELD');b.merge_threshold=.01;a=o.modifiers.new('d','DECIMATE');a.ratio=14000/len(m.polygons)/1.0 if len(m.polygons[0].vertices)==3 else 7000/len(m.polygons);a.use_collapse_triangulate=True
    g=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(g).to_mesh();e.calc_loop_triangles()
    A=np.empty(len(e.vertices)*3);e.vertices.foreach_get('co',A);I=np.empty(len(e.loop_triangles)*3,np.int32);e.loop_triangles.foreach_get('vertices',I);A=A.reshape(-1,3)
    # заднюю плоскость не видно, выкидываем
    T=I.reshape(-1,3);T=T[~(A[T][:,:,2].max(1)<.05)];u,inv=np.unique(T,return_inverse=True);A=A[u];T=inv.reshape(-1,3)
    # нормали с весом по площади и углу
    F=np.cross(A[T[:,1]]-A[T[:,0]],A[T[:,2]]-A[T[:,0]]);N=np.zeros_like(A)
    for c in range(3):np.add.at(N,T[:,c],F)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    print(n,len(A),len(T),A.min(0),A.max(0))
    raw=struct.pack('<II',len(A),len(T))+np.round(A*200).astype('<i2').tobytes()+np.round(N*32000).astype('<i2').tobytes()+T.astype('<u2').tobytes()
    open(f'/home/claude/fb/site/img/{n}.bin','wb').write(raw);print(len(raw))
