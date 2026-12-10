using Microsoft.AspNetCore.Mvc;using Microsoft.EntityFrameworkCore;using DepEdSchoolCMS.Api.Data;using DepEdSchoolCMS.Api.Models;using DepEdSchoolCMS.Api.Security;
namespace DepEdSchoolCMS.Api.Controllers;
[ApiController][Route("api/content")]
public class ContentController(SchoolCmsDbContext db):ControllerBase{
 [HttpGet("articles")]public async Task<IEnumerable<Article>> Articles(string? category=null)=>await db.Articles.Where(x=>x.Status=="Published"&&(category==null||x.Category==category)).OrderByDescending(x=>x.PublishedAt).ToListAsync();
 [HttpGet("articles/{id:int}")]public async Task<ActionResult<Article>> Article(int id)=>await db.Articles.FindAsync(id) is { } a?a:NotFound();
 [HttpPost("articles")]public async Task<ActionResult<Article>> Create(Article a){if(SessionAuth.EnsureSystemAdmin(Request,out _) is { } authErr)return authErr;a.Id=0;a.CreatedAt=DateTime.UtcNow;db.Articles.Add(a);await db.SaveChangesAsync();return Ok(a);}
 [HttpPut("articles/{id:int}")]public async Task<IActionResult> Edit(int id,Article input){if(SessionAuth.EnsureSystemAdmin(Request,out _) is { } authErr)return authErr;var a=await db.Articles.FindAsync(id);if(a==null)return NotFound();input.Id=id;db.Entry(a).CurrentValues.SetValues(input);await db.SaveChangesAsync();return Ok(a);}
 [HttpDelete("articles/{id:int}")]public async Task<IActionResult> Delete(int id){if(SessionAuth.EnsureSystemAdmin(Request,out _) is { } authErr)return authErr;var a=await db.Articles.FindAsync(id);if(a==null)return NotFound();db.Remove(a);await db.SaveChangesAsync();return NoContent();}
 [HttpGet("announcements")]public async Task<IEnumerable<Announcement>> Announcements()=>await db.Announcements.Where(x=>x.IsPublished).OrderByDescending(x=>x.CreatedAt).ToListAsync();
 [HttpPost("announcements")]public async Task<ActionResult<Announcement>> AddAnnouncement(Announcement a){if(SessionAuth.EnsureSystemAdmin(Request,out _) is { } authErr)return authErr;a.Id=0;db.Add(a);await db.SaveChangesAsync();return Ok(a);}
 [HttpGet("events")]public async Task<IEnumerable<EventItem>> Events()=>await db.Events.OrderBy(x=>x.EventDate).ToListAsync();
 [HttpPost("events")]public async Task<ActionResult<EventItem>> AddEvent(EventItem e){if(SessionAuth.EnsureSystemAdmin(Request,out _) is { } authErr)return authErr;e.Id=0;db.Add(e);await db.SaveChangesAsync();return Ok(e);}
}
