import {prisma} from "../../config/db.js"
import { ApiError } from "../../utils/ApiError.js"

export const validateBlogsRelations = async ( categoryId:number,tagIds:number[] ) =>{
    const [category,tags] = await Promise.all([
        prisma.category.findUnique({
            where:{ id:categoryId },
            select:{id:true}
        }),
        prisma.tag.findMany({
            where:{id:{in:tagIds}},
            select:{id:true}
        })
    ])

    if(!category){
        throw new ApiError(404,"Category not found")
    }

    if(tags.length !== tagIds.length){
        throw new ApiError(400,"One or more tags are invalid")
    }
}